import type { DbClient } from "@/infrastructure/database/types";

export function ensureInteraction(db: DbClient, userId: string, cardId: string) {
  return db.cardInteraction.upsert({
    where: { userId_cardId: { userId, cardId } },
    create: { userId, cardId },
    update: {},
  });
}

/** Atomically claims the first completion. Returns true only for the request that won. */
export async function claimCompletion(db: DbClient, interactionId: string, now: Date) {
  const result = await db.cardInteraction.updateMany({
    where: { id: interactionId, completedAt: null },
    data: { completedAt: now },
  });
  return result.count === 1;
}

export function setInteractionFlags(
  db: DbClient,
  userId: string,
  cardId: string,
  flags: { liked?: boolean; saved?: boolean },
  now: Date,
) {
  const data = {
    ...(flags.liked !== undefined ? { liked: flags.liked } : {}),
    ...(flags.saved !== undefined ? { saved: flags.saved, savedAt: flags.saved ? now : null } : {}),
  };
  return db.cardInteraction.upsert({
    where: { userId_cardId: { userId, cardId } },
    create: { userId, cardId, ...data },
    update: data,
  });
}
