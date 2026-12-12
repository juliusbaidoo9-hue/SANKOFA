import type { CardType, ContentOrigin, ContentStatus, Prisma } from "@prisma/client";
import type { AdminClaimInput, AdminQuizQuestionInput } from "@sankofa/contracts";
import type { DbClient } from "@/infrastructure/database/types";
import { ValidationError } from "@/shared/errors/app-error";

export const editorCardInclude = {
  questions: { orderBy: { position: "asc" } },
  image: true,
  claims: {
    orderBy: { position: "asc" },
    include: {
      checkedBy: { select: { authIdentities: { select: { email: true }, take: 1 } } },
    },
  },
} satisfies Prisma.ContentCardInclude;

export type EditorCard = Prisma.ContentCardGetPayload<{ include: typeof editorCardInclude }>;

export function findEditorCard(db: DbClient, id: string) {
  return db.contentCard.findUnique({ where: { id }, include: editorCardInclude });
}

export interface CardListFilter {
  status?: ContentStatus;
  type?: CardType;
  origin?: ContentOrigin;
  q?: string;
  skip: number;
  take: number;
}

function listWhere(f: Omit<CardListFilter, "skip" | "take" | "status">) {
  const where: Prisma.ContentCardWhereInput = {};
  if (f.type) where.type = f.type;
  if (f.origin) where.origin = f.origin;
  if (f.q) where.title = { contains: f.q, mode: "insensitive" };
  return where;
}

export async function listEditorCards(db: DbClient, f: CardListFilter) {
  const base = listWhere(f);
  const where = f.status ? { ...base, status: f.status } : base;
  const [items, total, grouped] = await Promise.all([
    db.contentCard.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: f.skip,
      take: f.take,
      select: {
        id: true,
        type: true,
        status: true,
        origin: true,
        title: true,
        worlds: true,
        publishedAt: true,
        updatedAt: true,
        _count: { select: { questions: true, claims: { where: { status: { not: "VERIFIED" } } } } },
      },
    }),
    db.contentCard.count({ where }),
    db.contentCard.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
  ]);
  return { items, total, grouped };
}

export type CardWriteData = Omit<
  Prisma.ContentCardUncheckedCreateInput,
  "id" | "questions" | "claims" | "interactions" | "createdAt" | "updatedAt"
>;

export function findCardByExternalId(db: DbClient, externalId: string) {
  return db.contentCard.findUnique({ where: { externalId }, select: { id: true, status: true } });
}

export function createCardRow(db: DbClient, data: CardWriteData) {
  return db.contentCard.create({ data, select: { id: true } });
}

export function updateCardRow(
  db: DbClient,
  id: string,
  data: Prisma.ContentCardUncheckedUpdateInput,
) {
  return db.contentCard.update({ where: { id }, data, select: { id: true } });
}

/**
 * Replaces a card's quiz questions with the editor's list: keeps ids that
 * belong to this card, creates new ones, deletes the ones that were removed.
 */
export async function syncQuestions(db: DbClient, cardId: string, input: AdminQuizQuestionInput[]) {
  const existing = await db.quizQuestion.findMany({ where: { cardId }, select: { id: true } });
  const owned = new Set(existing.map((q) => q.id));
  for (const q of input) {
    if (q.id && !owned.has(q.id)) throw new ValidationError("Unknown quiz question.", { id: q.id });
  }
  const kept = new Set(input.flatMap((q) => (q.id ? [q.id] : [])));
  await db.quizQuestion.deleteMany({ where: { cardId, id: { notIn: [...kept] } } });
  for (const [position, q] of input.entries()) {
    const data = {
      position,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    };
    if (q.id) await db.quizQuestion.update({ where: { id: q.id }, data });
    else await db.quizQuestion.create({ data: { ...data, cardId } });
  }
}

/**
 * Replaces a card's fact-check claims. A claim whose text, kind or sources
 * changed goes back to Unchecked, so an edit can never keep a stale verdict.
 */
export async function syncClaims(db: DbClient, cardId: string, input: AdminClaimInput[]) {
  const existing = await db.contentClaim.findMany({ where: { cardId } });
  const byId = new Map(existing.map((c) => [c.id, c]));
  for (const c of input) {
    if (c.id && !byId.has(c.id)) throw new ValidationError("Unknown fact.", { id: c.id });
  }
  const kept = new Set(input.flatMap((c) => (c.id ? [c.id] : [])));
  await db.contentClaim.deleteMany({ where: { cardId, id: { notIn: [...kept] } } });
  for (const [position, c] of input.entries()) {
    const sources = c.sources ?? [];
    const before = c.id ? byId.get(c.id) : undefined;
    if (before) {
      const changed =
        before.text !== c.text ||
        before.kind !== c.kind ||
        before.sources.join("\n") !== sources.join("\n");
      await db.contentClaim.update({
        where: { id: before.id },
        data: {
          position,
          text: c.text,
          kind: c.kind,
          sources,
          ...(changed
            ? { status: "UNCHECKED", checkedById: null, checkedAt: null, note: null }
            : {}),
        },
      });
    } else {
      await db.contentClaim.create({
        data: { cardId, position, text: c.text, kind: c.kind, sources },
      });
    }
  }
}

export function findClaim(db: DbClient, cardId: string, claimId: string) {
  return db.contentClaim.findFirst({ where: { id: claimId, cardId } });
}

export function updateClaimVerdict(
  db: DbClient,
  claimId: string,
  data: Prisma.ContentClaimUncheckedUpdateInput,
) {
  return db.contentClaim.update({ where: { id: claimId }, data });
}

export async function listQuizBank(db: DbClient, f: { q?: string; skip: number; take: number }) {
  const where: Prisma.QuizQuestionWhereInput = f.q
    ? {
        OR: [
          { prompt: { contains: f.q, mode: "insensitive" } },
          { card: { title: { contains: f.q, mode: "insensitive" } } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    db.quizQuestion.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      skip: f.skip,
      take: f.take,
      include: { card: { select: { id: true, title: true, type: true, status: true } } },
    }),
    db.quizQuestion.count({ where }),
  ]);
  const ids = items.map((q) => q.id);
  const stats = ids.length
    ? await db.quizAttempt.groupBy({
        by: ["questionId", "isCorrect"],
        where: { questionId: { in: ids }, attemptNumber: 1 },
        _count: { _all: true },
      })
    : [];
  return { items, total, stats };
}

export function findActorEmail(db: DbClient, userId: string) {
  return db.authIdentity.findFirst({ where: { userId }, select: { email: true } });
}

const scheduleSelect = {
  id: true,
  title: true,
  type: true,
  status: true,
  origin: true,
  worlds: true,
  publishedAt: true,
} as const;

/** Scheduled and published cards going live in [start, end), plus approved cards with no date. */
export async function listScheduleCards(db: DbClient, start: Date, end: Date) {
  const [dated, unscheduled] = await Promise.all([
    db.contentCard.findMany({
      where: {
        status: { in: ["SCHEDULED", "PUBLISHED"] },
        publishedAt: { gte: start, lt: end },
      },
      orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
      select: scheduleSelect,
      take: 500,
    }),
    db.contentCard.findMany({
      where: { status: "APPROVED" },
      orderBy: [{ updatedAt: "asc" }, { id: "asc" }],
      select: scheduleSelect,
      take: 100,
    }),
  ]);
  return { dated, unscheduled };
}
