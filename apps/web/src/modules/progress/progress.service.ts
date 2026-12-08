import type {
  CardInteraction,
  CompleteCardRequest,
  CompleteCardResult,
  FeedCard,
  UpdateCardInteractionRequest,
} from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { findPublishedCard, findSavedCards } from "@/modules/content";
import { mapCardsForViewer } from "@/modules/feed";
import { recordProgress, XP_RULES, type PendingAward } from "@/modules/gamification";
import { getLearnerContext } from "@/modules/users";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import { claimCompletion, ensureInteraction, setInteractionFlags } from "./progress.repository";

const SAVED_LIMIT = 100;

/**
 * Marks a card as finished and pays its XP once:
 * Skill Bite +10, "What would you do?" +15 (needs a choice). Other card types
 * count towards the daily goal and streak without XP of their own.
 * Completion, XP, daily goal and streak are written in one transaction.
 */
export async function completeCard(
  actor: AuthActor | null,
  cardId: string,
  input: CompleteCardRequest,
  db: typeof prisma = prisma,
  now: Date = new Date(),
): Promise<CompleteCardResult> {
  const { userId } = assertAuthenticated(actor);
  const card = await findPublishedCard(db, cardId, now);
  if (!card) throw new NotFoundError("Card not found.");

  if (card.type === "DILEMMA" && input.choiceIndex === undefined) {
    throw new ValidationError("Pick one of the choices first.", { field: "choiceIndex" });
  }

  const { learner } = await getLearnerContext(db, userId);

  return db.$transaction(async (tx) => {
    const interaction = await ensureInteraction(tx, userId, card.id);
    const claimed = await claimCompletion(tx, interaction.id, now);

    const awards: PendingAward[] = [];
    if (claimed && card.type === "SKILL_BITE") {
      awards.push({
        reason: "SKILL_BITE_COMPLETED",
        amount: XP_RULES.SKILL_BITE_COMPLETED,
        sourceKey: `card:${card.id}`,
      });
    }
    if (claimed && card.type === "DILEMMA") {
      awards.push({
        reason: "DILEMMA_ANSWERED",
        amount: XP_RULES.DILEMMA_ANSWERED,
        sourceKey: `card:${card.id}`,
      });
    }

    // Quiz cards earn time through their answers, so completion adds no extra seconds.
    const seconds = claimed && card.type !== "QUIZ" ? card.estimatedSeconds : 0;
    const reward = await recordProgress(tx, learner, { awards, secondsLearned: seconds }, now);
    return { cardId: card.id, alreadyCompleted: !claimed, reward };
  });
}

export async function updateCardInteraction(
  actor: AuthActor | null,
  cardId: string,
  input: UpdateCardInteractionRequest,
  db: typeof prisma = prisma,
  now: Date = new Date(),
): Promise<CardInteraction> {
  const { userId } = assertAuthenticated(actor);
  const card = await findPublishedCard(db, cardId, now);
  if (!card) throw new NotFoundError("Card not found.");
  const row = await setInteractionFlags(db, userId, card.id, input, now);
  return {
    cardId: card.id,
    liked: row.liked,
    saved: row.saved,
    completed: Boolean(row.completedAt),
  };
}

export async function listSavedCards(
  actor: AuthActor | null,
  db: typeof prisma = prisma,
  now: Date = new Date(),
): Promise<FeedCard[]> {
  const { userId } = assertAuthenticated(actor);
  const cards = await findSavedCards(db, userId, now, SAVED_LIMIT);
  const mapped = await mapCardsForViewer(db, userId, cards);
  return mapped.sort((a, b) => (b.publishedAt > a.publishedAt ? 1 : -1));
}
