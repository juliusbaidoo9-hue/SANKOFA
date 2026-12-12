import type { Prisma } from "@prisma/client";
import {
  ADMIN_PAGE_SIZE,
  AdminCardInputSchema,
  AdminCardListQuerySchema,
  AdminQuizBankQuerySchema,
  AiDraftInputSchema,
  ClaimVerdictRequestSchema,
  ContentStatusSchema,
  EditorialTransitionRequestSchema,
  type AdminCard,
  type AdminCardList,
  type AdminMe,
  type AdminQuizBankItem,
  type AuditEntry,
  type ContentStatus,
} from "@sankofa/contracts";
import type { z } from "zod";
import {
  AdminScheduleQuerySchema,
  type AdminSchedule,
  type ScheduleEntry,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { addDays, buildScheduleDays, dayKey, startOfDay } from "./schedule.domain";
import { findAuditEntries, recordAudit } from "@/modules/audit";
import { assertHasRole, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { parseSchema } from "@/shared/validation/parse-schema";
import {
  CMS_READ_ROLES,
  EDITORIAL_ROLES,
  allowedActions,
  checkReadiness,
  isEditable,
  isLive,
  planTransition,
} from "./editorial.domain";
import {
  createCardRow,
  findCardByExternalId,
  findActorEmail,
  findClaim,
  findEditorCard,
  listEditorCards,
  listQuizBank,
  listScheduleCards,
  syncClaims,
  syncQuestions,
  updateCardRow,
  updateClaimVerdict,
  type EditorCard,
} from "./editorial.repository";

/**
 * Admin CMS use cases: card editor, editorial workflow, fact-check,
 * AI drafts inbox and quiz bank. Every write is audit-logged in the same transaction.
 */

type Db = typeof prisma;
type ParsedCardInput = z.output<typeof AdminCardInputSchema>;
type ParsedAiDraft = z.output<typeof AiDraftInputSchema>;

const firstEmail = (u: { authIdentities: { email: string | null }[] } | null) =>
  u?.authIdentities[0]?.email ?? null;

function readinessOf(card: EditorCard) {
  return checkReadiness({
    type: card.type,
    origin: card.origin,
    title: card.title,
    body: card.body,
    worlds: card.worlds,
    sourceName: card.sourceName,
    sourceUrl: card.sourceUrl,
    disclaimer: card.disclaimer,
    questionCount: card.questions.length,
    isFirstWin: card.isFirstWin,
    claims: card.claims,
  });
}

export function toAdminCard(card: EditorCard, now: Date): AdminCard {
  return {
    id: card.id,
    type: card.type,
    status: card.status,
    isLive: isLive(card.status, card.publishedAt, now),
    origin: card.origin,
    title: card.title,
    body: card.body,
    worlds: card.worlds,
    industries: card.industries,
    level: card.level,
    frameworkTags: card.frameworkTags,
    estimatedSeconds: card.estimatedSeconds,
    sourceName: card.sourceName,
    sourceUrl: card.sourceUrl,
    disclaimer: card.disclaimer,
    image: card.image
      ? { id: card.image.id, url: card.image.url, alt: card.image.alt, credit: card.image.credit }
      : null,
    isEvergreen: card.isEvergreen,
    isFirstWin: card.isFirstWin,
    publishedAt: card.publishedAt?.toISOString() ?? null,
    reviewNote: card.reviewNote,
    ai:
      card.aiModel && card.aiPromptVersion
        ? { model: card.aiModel, promptVersion: card.aiPromptVersion }
        : null,
    questions: card.questions.map((q) => ({
      id: q.id,
      position: q.position,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    })),
    claims: card.claims.map((c) => ({
      id: c.id,
      position: c.position,
      text: c.text,
      kind: c.kind,
      sources: c.sources,
      status: c.status,
      note: c.note,
      checkedBy: firstEmail(c.checkedBy),
      checkedAt: c.checkedAt?.toISOString() ?? null,
    })),
    readiness: readinessOf(card),
    allowedActions: allowedActions(card.status),
    editable: isEditable(card.status),
    createdAt: card.createdAt.toISOString(),
    updatedAt: card.updatedAt.toISOString(),
  };
}

async function loadCard(db: Db | Prisma.TransactionClient, id: string): Promise<EditorCard> {
  const card = await findEditorCard(db, id);
  if (!card) throw new NotFoundError("Card not found.");
  return card;
}

function cardColumns(input: ParsedCardInput | ParsedAiDraft) {
  return {
    type: input.type,
    title: input.title,
    body: input.body as Prisma.InputJsonValue,
    worlds: input.worlds,
    industries: input.industries,
    level: input.level,
    frameworkTags: input.frameworkTags,
    estimatedSeconds: input.estimatedSeconds,
    sourceName: input.sourceName,
    sourceUrl: input.sourceUrl,
    disclaimer: input.disclaimer,
    imageId: input.imageId,
  };
}

async function assertImageExists(db: Prisma.TransactionClient, imageId: string | null) {
  if (
    imageId &&
    !(await db.mediaAsset.findUnique({ where: { id: imageId }, select: { id: true } }))
  ) {
    throw new ValidationError("That photo is no longer in the library.", { field: "imageId" });
  }
}

/* ---------- Session ---------- */

export async function getAdminMe(actor: AuthActor | null, db: Db = prisma): Promise<AdminMe> {
  const a = assertHasRole(actor, CMS_READ_ROLES);
  const identity = await findActorEmail(db, a.userId);
  return {
    userId: a.userId,
    role: a.role,
    email: identity?.email ?? null,
    canEdit: EDITORIAL_ROLES.includes(a.role),
  };
}

/* ---------- Reading ---------- */

export async function listCards(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCardList> {
  assertHasRole(actor, CMS_READ_ROLES);
  const query = parseSchema(AdminCardListQuerySchema, rawQuery);
  const { items, total, grouped } = await listEditorCards(db, {
    status: query.status,
    type: query.type,
    origin: query.origin,
    q: query.q || undefined,
    skip: (query.page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  const statusCounts = Object.fromEntries(ContentStatusSchema.options.map((s) => [s, 0])) as Record<
    ContentStatus,
    number
  >;
  for (const g of grouped) statusCounts[g.status] = g._count._all;

  return {
    items: items.map((c) => ({
      id: c.id,
      type: c.type,
      status: c.status,
      isLive: isLive(c.status, c.publishedAt, now),
      origin: c.origin,
      title: c.title,
      worlds: c.worlds,
      publishedAt: c.publishedAt?.toISOString() ?? null,
      updatedAt: c.updatedAt.toISOString(),
      questionCount: c._count.questions,
      openClaims: c._count.claims,
    })),
    total,
    page: query.page,
    pageSize: ADMIN_PAGE_SIZE,
    statusCounts,
  };
}

export async function getCard(
  actor: AuthActor | null,
  id: string,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCard> {
  assertHasRole(actor, CMS_READ_ROLES);
  return toAdminCard(await loadCard(db, id), now);
}

export async function getCardAudit(
  actor: AuthActor | null,
  id: string,
  db: Db = prisma,
): Promise<AuditEntry[]> {
  assertHasRole(actor, CMS_READ_ROLES);
  await loadCard(db, id);
  const rows = await findAuditEntries(db, "content_card", id);
  return rows.map((r) => ({
    id: r.id,
    action: r.action,
    actor: firstEmail(r.actor),
    fromStatus: r.fromStatus,
    toStatus: r.toStatus,
    note: r.note,
    createdAt: r.createdAt.toISOString(),
  }));
}

/* ---------- Writing ---------- */

export async function createCard(
  actor: AuthActor | null,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCard> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const input = parseSchema(AdminCardInputSchema, rawInput);
  const id = await db.$transaction(async (tx) => {
    await assertImageExists(tx, input.imageId);
    const { id } = await createCardRow(tx, {
      ...cardColumns(input),
      isEvergreen: input.isEvergreen,
      isFirstWin: input.isFirstWin,
      status: "DRAFT",
      origin: "HUMAN",
    });
    await syncQuestions(tx, id, input.questions);
    await syncClaims(tx, id, input.claims);
    await recordAudit(tx, {
      actorId: a.userId,
      action: "card.create",
      entityType: "content_card",
      entityId: id,
      toStatus: "DRAFT",
    });
    return id;
  });
  return toAdminCard(await loadCard(db, id), now);
}

export async function updateCard(
  actor: AuthActor | null,
  id: string,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCard> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const input = parseSchema(AdminCardInputSchema, rawInput);
  await db.$transaction(async (tx) => {
    const card = await loadCard(tx, id);
    if (!isEditable(card.status)) {
      throw new ValidationError("Move this card back to draft before editing it.", {
        status: card.status,
      });
    }
    await assertImageExists(tx, input.imageId);
    await updateCardRow(tx, id, {
      ...cardColumns(input),
      isEvergreen: input.isEvergreen,
      isFirstWin: input.isFirstWin,
    });
    await syncQuestions(tx, id, input.questions);
    await syncClaims(tx, id, input.claims);
    await recordAudit(tx, {
      actorId: a.userId,
      action: "card.update",
      entityType: "content_card",
      entityId: id,
      fromStatus: card.status,
      toStatus: card.status,
    });
  });
  return toAdminCard(await loadCard(db, id), now);
}

export async function transitionCard(
  actor: AuthActor | null,
  id: string,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCard> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const input = parseSchema(EditorialTransitionRequestSchema, rawInput);
  await db.$transaction(async (tx) => {
    const card = await loadCard(tx, id);
    const plan = planTransition(card, input.action, input, readinessOf(card), now);
    // Only one first-win card may be live; going live as first-win retires the old one.
    if (card.isFirstWin && (plan.to === "PUBLISHED" || plan.to === "SCHEDULED")) {
      await tx.contentCard.updateMany({
        where: { isFirstWin: true, id: { not: id } },
        data: { isFirstWin: false },
      });
    }
    await updateCardRow(tx, id, {
      status: plan.to,
      ...(plan.publishedAt !== undefined ? { publishedAt: plan.publishedAt } : {}),
      ...(plan.reviewNote !== undefined ? { reviewNote: plan.reviewNote } : {}),
    });
    await recordAudit(tx, {
      actorId: a.userId,
      action: `card.transition.${input.action}`,
      entityType: "content_card",
      entityId: id,
      fromStatus: card.status,
      toStatus: plan.to,
      note: input.note?.trim() || null,
      metadata: plan.publishedAt ? { publishAt: plan.publishedAt.toISOString() } : undefined,
    });
  });
  return toAdminCard(await loadCard(db, id), now);
}

/** Records a person's fact-check verdict on one claim. */
export async function setClaimVerdict(
  actor: AuthActor | null,
  cardId: string,
  claimId: string,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminCard> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const input = parseSchema(ClaimVerdictRequestSchema, rawInput);
  await db.$transaction(async (tx) => {
    const card = await loadCard(tx, cardId);
    if (!isEditable(card.status)) {
      throw new ValidationError("Move this card back to draft before changing its fact-check.");
    }
    const claim = await findClaim(tx, cardId, claimId);
    if (!claim) throw new NotFoundError("Fact not found.");
    const checked = input.status !== "UNCHECKED";
    await updateClaimVerdict(tx, claimId, {
      status: input.status,
      ...(input.sources ? { sources: input.sources } : {}),
      note: input.note?.trim() || null,
      checkedById: checked ? a.userId : null,
      checkedAt: checked ? now : null,
    });
    await recordAudit(tx, {
      actorId: a.userId,
      action: "claim.verdict",
      entityType: "content_card",
      entityId: cardId,
      fromStatus: claim.status,
      toStatus: input.status,
      note: input.note?.trim() || null,
      metadata: { claimId },
    });
  });
  return toAdminCard(await loadCard(db, cardId), now);
}

/* ---------- AI drafts inbox ---------- */

/**
 * Called by the AI content pipeline (internal, shared-secret auth).
 * The draft lands in the inbox as a Draft and can never skip human approval.
 * The audit entry has no actor: the pipeline is not a person.
 */
export async function ingestAiDraft(
  rawInput: unknown,
  db: Db = prisma,
): Promise<{ id: string; status: ContentStatus; duplicate: boolean }> {
  const input = parseSchema(AiDraftInputSchema, rawInput);
  return db.$transaction(async (tx) => {
    if (input.externalId) {
      const existing = await findCardByExternalId(tx, input.externalId);
      if (existing) return { id: existing.id, status: existing.status, duplicate: true };
    }
    await assertImageExists(tx, input.imageId);
    const { id } = await createCardRow(tx, {
      ...cardColumns(input),
      status: "DRAFT",
      origin: "AI",
      aiModel: input.ai.model,
      aiPromptVersion: input.ai.promptVersion,
      externalId: input.externalId ?? null,
    });
    await syncQuestions(tx, id, input.questions);
    await syncClaims(tx, id, input.claims);
    await tx.auditLog.create({
      data: {
        action: "card.ai_draft",
        entityType: "content_card",
        entityId: id,
        toStatus: "DRAFT",
        metadata: {
          model: input.ai.model,
          promptVersion: input.ai.promptVersion,
          externalId: input.externalId ?? null,
        },
      },
    });
    return { id, status: "DRAFT" as const, duplicate: false };
  });
}

/* ---------- Quiz bank ---------- */

export async function listQuizQuestions(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
): Promise<{ items: AdminQuizBankItem[]; total: number; page: number; pageSize: number }> {
  assertHasRole(actor, CMS_READ_ROLES);
  const query = parseSchema(AdminQuizBankQuerySchema, rawQuery);
  const { items, total, stats } = await listQuizBank(db, {
    q: query.q || undefined,
    skip: (query.page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  return {
    items: items.map((q) => {
      const right = stats.find((s) => s.questionId === q.id && s.isCorrect)?._count._all ?? 0;
      const wrong = stats.find((s) => s.questionId === q.id && !s.isCorrect)?._count._all ?? 0;
      const attempts = right + wrong;
      return {
        id: q.id,
        position: q.position,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        card: q.card,
        attempts,
        correctRate: attempts ? right / attempts : null,
      };
    }),
    total,
    page: query.page,
    pageSize: ADMIN_PAGE_SIZE,
  };
}

/** CMS schedule calendar: what goes live on each day, and approved cards still needing a date. */
export async function getSchedule(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminSchedule> {
  assertHasRole(actor, CMS_READ_ROLES);
  const query = parseSchema(AdminScheduleQuerySchema, rawQuery);
  const today = dayKey(now);
  const from = query.from ?? today;
  const end = addDays(from, query.days);
  const { dated, unscheduled } = await listScheduleCards(db, startOfDay(from), startOfDay(end));
  const toEntry = (c: (typeof dated)[number]): ScheduleEntry => ({
    id: c.id,
    title: c.title,
    type: c.type,
    status: c.status,
    origin: c.origin,
    worlds: c.worlds,
    publishedAt: c.publishedAt?.toISOString() ?? null,
    isLive: isLive(c.status, c.publishedAt, now),
  });
  const days = buildScheduleDays(dated, from, query.days).map((d) => ({
    ...d,
    items: d.items.map(toEntry),
  }));
  return {
    from,
    to: addDays(from, query.days - 1),
    today,
    days,
    unscheduled: unscheduled.map(toEntry),
  };
}
