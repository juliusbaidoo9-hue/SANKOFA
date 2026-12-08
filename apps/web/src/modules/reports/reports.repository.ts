import type { Prisma, ReportReason, ReportStatus } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

const reportInclude = {
  card: { select: { id: true, title: true, type: true, status: true } },
  resolvedBy: { select: { authIdentities: { select: { email: true }, take: 1 } } },
} satisfies Prisma.ContentReportInclude;

export type ReportRow = Prisma.ContentReportGetPayload<{ include: typeof reportInclude }>;

/** One report per learner per card: reporting again replaces the text and reopens it. */
export function upsertReport(
  db: DbClient,
  data: { cardId: string; userId: string; reason: ReportReason; message: string | null },
) {
  return db.contentReport.upsert({
    where: { cardId_userId: { cardId: data.cardId, userId: data.userId } },
    create: data,
    update: {
      reason: data.reason,
      message: data.message,
      status: "OPEN",
      resolutionNote: null,
      resolvedById: null,
      resolvedAt: null,
    },
    select: { id: true },
  });
}

export async function listReports(
  db: DbClient,
  f: { status: ReportStatus; cardId?: string; skip: number; take: number },
) {
  const base: Prisma.ContentReportWhereInput = f.cardId ? { cardId: f.cardId } : {};
  const [items, total, grouped] = await Promise.all([
    db.contentReport.findMany({
      where: { ...base, status: f.status },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: f.skip,
      take: f.take,
      include: reportInclude,
    }),
    db.contentReport.count({ where: { ...base, status: f.status } }),
    db.contentReport.groupBy({ by: ["status"], where: base, _count: { _all: true } }),
  ]);
  return { items, total, grouped };
}

export function findReport(db: DbClient, id: string) {
  return db.contentReport.findUnique({ where: { id }, include: reportInclude });
}

export function resolveReport(
  db: DbClient,
  id: string,
  data: { status: ReportStatus; note: string | null; resolvedById: string; at: Date },
) {
  return db.contentReport.update({
    where: { id },
    data: {
      status: data.status,
      resolutionNote: data.note,
      resolvedById: data.resolvedById,
      resolvedAt: data.at,
    },
    include: reportInclude,
  });
}

export async function qualityCounts(
  db: DbClient,
  f: { since: Date; now: Date; errorReasons: ReportReason[] },
) {
  const [liveCards, openReports, confirmed] = await Promise.all([
    db.contentCard.count({
      where: { status: { in: ["PUBLISHED", "SCHEDULED"] }, publishedAt: { lte: f.now } },
    }),
    db.contentReport.count({ where: { status: "OPEN" } }),
    db.contentReport.groupBy({
      by: ["cardId"],
      where: { status: "CONFIRMED", reason: { in: f.errorReasons }, resolvedAt: { gte: f.since } },
    }),
  ]);
  return { liveCards, openReports, cardsWithConfirmedErrors: confirmed.length };
}

export function countOpenReportsForCard(db: DbClient, cardId: string) {
  return db.contentReport.count({ where: { cardId, status: "OPEN" } });
}
