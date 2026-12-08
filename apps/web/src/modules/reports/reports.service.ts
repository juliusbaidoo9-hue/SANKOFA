import {
  ADMIN_PAGE_SIZE,
  AdminReportListQuerySchema,
  ERROR_REASONS,
  ReportCardRequestSchema,
  ReportStatusSchema,
  ResolveReportRequestSchema,
  type AdminReport,
  type ContentQuality,
  type ReportStatus,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { recordAudit } from "@/modules/audit";
import { findPublishedCard } from "@/modules/content/content.repository";
import { CMS_READ_ROLES, EDITORIAL_ROLES } from "@/modules/content/editorial.domain";
import { assertAuthenticated, assertHasRole, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { parseSchema } from "@/shared/validation/parse-schema";
import { QUALITY_WINDOW_DAYS, errorsPer1000 } from "./reports.domain";
import {
  findReport,
  listReports,
  qualityCounts,
  resolveReport,
  upsertReport,
  type ReportRow,
} from "./reports.repository";

type Db = typeof prisma;

function toAdminReport(r: ReportRow): AdminReport {
  return {
    id: r.id,
    reason: r.reason,
    message: r.message,
    status: r.status,
    resolutionNote: r.resolutionNote,
    resolvedBy: r.resolvedBy?.authIdentities[0]?.email ?? null,
    resolvedAt: r.resolvedAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
    card: r.card,
  };
}

/** A learner flags a mistake on a live card. Editors never see who sent it. */
export async function reportCard(
  actor: AuthActor | null,
  cardId: string,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
) {
  const { userId } = assertAuthenticated(actor);
  const input = parseSchema(ReportCardRequestSchema, rawInput);
  const card = await findPublishedCard(db, cardId, now);
  if (!card) throw new NotFoundError("Card not found.");
  if (input.reason === "OTHER" && !input.message) {
    throw new ValidationError("Tell us what's wrong.", { field: "message" });
  }
  await upsertReport(db, {
    cardId: card.id,
    userId,
    reason: input.reason,
    message: input.message || null,
  });
  return { cardId: card.id, received: true as const };
}

export async function listReportsForAdmin(
  actor: AuthActor | null,
  rawQuery: unknown,
  db: Db = prisma,
) {
  assertHasRole(actor, CMS_READ_ROLES);
  const query = parseSchema(AdminReportListQuerySchema, rawQuery);
  const { items, total, grouped } = await listReports(db, {
    status: query.status,
    cardId: query.cardId,
    skip: (query.page - 1) * ADMIN_PAGE_SIZE,
    take: ADMIN_PAGE_SIZE,
  });
  const statusCounts = Object.fromEntries(ReportStatusSchema.options.map((s) => [s, 0])) as Record<
    ReportStatus,
    number
  >;
  for (const g of grouped) statusCounts[g.status] = g._count._all;
  return {
    items: items.map(toAdminReport),
    total,
    page: query.page,
    pageSize: ADMIN_PAGE_SIZE,
    statusCounts,
  };
}

/** An editor confirms (a real mistake) or dismisses a report. Audit-logged. */
export async function resolveReportForAdmin(
  actor: AuthActor | null,
  reportId: string,
  rawInput: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<AdminReport> {
  const a = assertHasRole(actor, EDITORIAL_ROLES);
  const input = parseSchema(ResolveReportRequestSchema, rawInput);
  return db.$transaction(async (tx) => {
    const report = await findReport(tx, reportId);
    if (!report) throw new NotFoundError("Report not found.");
    const updated = await resolveReport(tx, reportId, {
      status: input.status,
      note: input.note?.trim() || null,
      resolvedById: a.userId,
      at: now,
    });
    await recordAudit(tx, {
      actorId: a.userId,
      action: "report.resolve",
      entityType: "content_card",
      entityId: report.cardId,
      fromStatus: report.status,
      toStatus: input.status,
      note: input.note?.trim() || null,
      metadata: { reportId, reason: report.reason },
    });
    return toAdminReport(updated);
  });
}

export async function getContentQuality(
  actor: AuthActor | null,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<ContentQuality> {
  assertHasRole(actor, CMS_READ_ROLES);
  const since = new Date(now.getTime() - QUALITY_WINDOW_DAYS * 86_400_000);
  const counts = await qualityCounts(db, { since, now, errorReasons: [...ERROR_REASONS] });
  return {
    windowDays: QUALITY_WINDOW_DAYS,
    ...counts,
    errorsPer1000: errorsPer1000(counts.cardsWithConfirmedErrors, counts.liveCards),
  };
}
