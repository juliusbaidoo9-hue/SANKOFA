import type { Industry, Prisma, World } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

const withQuestions = { questions: true, image: true } as const;

/** Live in the feed: Published, or Scheduled once the go-live time has passed. */
export const LIVE_STATUSES = ["PUBLISHED", "SCHEDULED"] as const;

export function publishedWhere(now: Date): Prisma.ContentCardWhereInput {
  return { status: { in: [...LIVE_STATUSES] }, publishedAt: { lte: now } };
}

export function findPublishedCard(db: DbClient, cardId: string, now: Date) {
  return db.contentCard.findFirst({
    where: { id: cardId, ...publishedWhere(now) },
    include: withQuestions,
  });
}

export interface FreshFeedFilter {
  userId: string;
  worlds: World[];
  industry: Industry | null;
  now: Date;
  after: { publishedAt: Date; id: string } | null;
  take: number;
}

/** Newest-first published cards in the learner's worlds that they have not completed. */
export function findFreshCards(db: DbClient, f: FreshFeedFilter) {
  return db.contentCard.findMany({
    where: {
      AND: [
        publishedWhere(f.now),
        { worlds: { hasSome: f.worlds } },
        f.industry
          ? { OR: [{ industries: { isEmpty: true } }, { industries: { has: f.industry } }] }
          : {},
        { interactions: { none: { userId: f.userId, completedAt: { not: null } } } },
        f.after
          ? {
              OR: [
                { publishedAt: { lt: f.after.publishedAt } },
                { publishedAt: f.after.publishedAt, id: { lt: f.after.id } },
              ],
            }
          : {},
      ],
    },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: f.take,
    include: withQuestions,
  });
}

/** Evergreen cards served after "You're all caught up", oldest first. */
export function findEvergreenCards(
  db: DbClient,
  f: { worlds: World[]; now: Date; after: { publishedAt: Date; id: string } | null; take: number },
) {
  return db.contentCard.findMany({
    where: {
      AND: [
        publishedWhere(f.now),
        { isEvergreen: true },
        { worlds: { hasSome: f.worlds } },
        f.after
          ? {
              OR: [
                { publishedAt: { gt: f.after.publishedAt } },
                { publishedAt: f.after.publishedAt, id: { gt: f.after.id } },
              ],
            }
          : {},
      ],
    },
    orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
    take: f.take,
    include: withQuestions,
  });
}

export function findLatestPublic(db: DbClient, now: Date, take: number) {
  return db.contentCard.findMany({
    where: { ...publishedWhere(now), worlds: { has: "BUSINESS" } },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take,
    include: withQuestions,
  });
}

export function findFirstWinCard(db: DbClient, now: Date) {
  return db.contentCard.findFirst({
    where: { ...publishedWhere(now), isFirstWin: true },
    orderBy: [{ publishedAt: "desc" }],
    include: withQuestions,
  });
}

export function findSavedCards(db: DbClient, userId: string, now: Date, take: number) {
  return db.contentCard.findMany({
    where: { ...publishedWhere(now), interactions: { some: { userId, saved: true } } },
    include: withQuestions,
    take,
  });
}

export async function loadViewerStates(db: DbClient, userId: string, cardIds: string[]) {
  if (cardIds.length === 0) {
    return { interactions: [], correctAttempts: [] };
  }
  const [interactions, correctAttempts] = await Promise.all([
    db.cardInteraction.findMany({ where: { userId, cardId: { in: cardIds } } }),
    db.quizAttempt.findMany({
      where: { userId, isCorrect: true, question: { cardId: { in: cardIds } } },
      select: { questionId: true },
    }),
  ]);
  return { interactions, correctAttempts };
}
