import {
  FEED_PAGE_SIZE,
  GUEST_PREVIEW_SIZE,
  type FeedCard,
  type FeedPage,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import type { DbClient } from "@/infrastructure/database/types";
import {
  findEvergreenCards,
  findFirstWinCard,
  findFreshCards,
  findLatestPublic,
  loadViewerStates,
  toFeedCard,
  type CardWithQuestions,
} from "@/modules/content";
import { getLearnerContext } from "@/modules/users";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { decodeFeedCursor, encodeFeedCursor, planAfterFresh, type FeedCursor } from "./feed.domain";

/** Maps cards for one viewer, attaching like/save/completion and answered quiz state. */
export async function mapCardsForViewer(
  db: DbClient,
  userId: string,
  cards: CardWithQuestions[],
): Promise<FeedCard[]> {
  const { interactions, correctAttempts } = await loadViewerStates(
    db,
    userId,
    cards.map((c) => c.id),
  );
  const byCard = new Map(interactions.map((i) => [i.cardId, i]));
  const correct = new Set(correctAttempts.map((a) => a.questionId));

  return cards.flatMap((card) => {
    const i = byCard.get(card.id);
    const mapped = toFeedCard(card, {
      liked: i?.liked ?? false,
      saved: i?.saved ?? false,
      completed: Boolean(i?.completedAt),
      correctQuestionIds: correct,
    });
    return mapped ? [mapped] : [];
  });
}

export async function getFeedPage(
  actor: AuthActor | null,
  cursorParam: string | undefined,
  db: DbClient = prisma,
  now: Date = new Date(),
): Promise<FeedPage> {
  const { userId } = assertAuthenticated(actor);
  const { profile } = await getLearnerContext(db, userId);

  let cursor: FeedCursor = { phase: "fresh", after: null };
  if (cursorParam) {
    const decoded = decodeFeedCursor(cursorParam);
    if (!decoded) throw new ValidationError("Invalid feed cursor.");
    cursor = decoded;
  }

  const worlds = profile.worlds.length > 0 ? profile.worlds : ["BUSINESS" as const];
  let cards: CardWithQuestions[] = [];
  let next: FeedCursor | null = null;
  let caughtUp = cursor.phase === "evergreen";
  let evergreenStartIndex: number | null = null;

  if (cursor.phase === "fresh") {
    const rows = await findFreshCards(db, {
      userId,
      worlds,
      industry: profile.industry,
      now,
      after: cursor.after,
      take: FEED_PAGE_SIZE + 1,
    });
    const plan = planAfterFresh(rows, FEED_PAGE_SIZE);
    cards = plan.served;
    next = plan.next;
    if (!plan.hasMoreFresh) {
      caughtUp = true;
      cursor = { phase: "evergreen", after: null };
    }
  }

  if (caughtUp && cards.length < FEED_PAGE_SIZE) {
    const want = FEED_PAGE_SIZE - cards.length;
    const seen = new Set(cards.map((c) => c.id));
    const evergreen = (
      await findEvergreenCards(db, { worlds, now, after: cursor.after, take: want + 1 })
    ).filter((c) => !seen.has(c.id));
    const servedEvergreen = evergreen.slice(0, want);
    if (servedEvergreen.length > 0) evergreenStartIndex = cards.length;
    cards = [...cards, ...servedEvergreen];
    const last = servedEvergreen.at(-1);
    next =
      evergreen.length > want && last?.publishedAt
        ? { phase: "evergreen", after: { publishedAt: last.publishedAt, id: last.id } }
        : null;
  }

  const mapped = await mapCardsForViewer(db, userId, cards);
  if (evergreenStartIndex !== null) {
    // Mapping may drop invalid cards; recount fresh cards that survived.
    const freshIds = new Set(cards.slice(0, evergreenStartIndex).map((c) => c.id));
    evergreenStartIndex = mapped.filter((c) => freshIds.has(c.id)).length;
  }
  return {
    cards: mapped,
    nextCursor: next ? encodeFeedCursor(next) : null,
    caughtUp,
    evergreenStartIndex,
  };
}

/** Public guest preview: the latest few Business cards, no viewer state. */
export async function getGuestPreview(
  db: DbClient = prisma,
  now: Date = new Date(),
): Promise<FeedPage> {
  const rows = await findLatestPublic(db, now, GUEST_PREVIEW_SIZE);
  return {
    cards: rows.flatMap((c) => {
      const mapped = toFeedCard(c, null);
      return mapped ? [mapped] : [];
    }),
    nextCursor: null,
    caughtUp: false,
    evergreenStartIndex: null,
  };
}

/** Onboarding step 9: the "first win" card with its quiz question. */
export async function getFirstWinCard(
  actor: AuthActor | null,
  db: DbClient = prisma,
  now: Date = new Date(),
): Promise<FeedCard> {
  const { userId } = assertAuthenticated(actor);
  const card = await findFirstWinCard(db, now);
  if (!card) throw new NotFoundError("No first-win card is published yet.");
  const [mapped] = await mapCardsForViewer(db, userId, [card]);
  if (!mapped) throw new NotFoundError("No first-win card is published yet.");
  return mapped;
}
