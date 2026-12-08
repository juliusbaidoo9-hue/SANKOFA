import type { XpReason } from "@prisma/client";
import type { DbClient } from "@/infrastructure/database/types";

export function findGamificationProfile(db: DbClient, userId: string) {
  return db.gamificationProfile.findUnique({ where: { userId } });
}

export function ensureGamificationProfile(db: DbClient, userId: string) {
  return db.gamificationProfile.upsert({ where: { userId }, create: { userId }, update: {} });
}

export function findDailyActivity(db: DbClient, userId: string, localDate: string) {
  return db.dailyActivity.findUnique({ where: { userId_localDate: { userId, localDate } } });
}

/**
 * Inserts an XP ledger row unless the same (userId, sourceKey) already exists.
 * Uses ON CONFLICT DO NOTHING so a duplicate never aborts the surrounding transaction.
 * Returns true when the award was newly recorded.
 */
export async function insertXpEventIfNew(
  db: DbClient,
  input: { userId: string; reason: XpReason; amount: number; sourceKey: string; localDate: string },
): Promise<boolean> {
  const result = await db.xpEvent.createMany({ data: [input], skipDuplicates: true });
  return result.count === 1;
}

export function upsertDailyActivity(
  db: DbClient,
  input: { userId: string; localDate: string; addSeconds: number; addXp: number; goalMet: boolean },
) {
  return db.dailyActivity.upsert({
    where: { userId_localDate: { userId: input.userId, localDate: input.localDate } },
    create: {
      userId: input.userId,
      localDate: input.localDate,
      secondsLearned: input.addSeconds,
      xpEarned: input.addXp,
      goalMet: input.goalMet,
    },
    update: {
      secondsLearned: { increment: input.addSeconds },
      xpEarned: { increment: input.addXp },
      ...(input.goalMet ? { goalMet: true } : {}),
    },
  });
}

export function updateGamificationProfile(
  db: DbClient,
  userId: string,
  data: {
    addXp: number;
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string | null;
    freezeUsedWeek: string | null;
  },
) {
  return db.gamificationProfile.update({
    where: { userId },
    data: {
      totalXp: { increment: data.addXp },
      currentStreak: data.currentStreak,
      longestStreak: data.longestStreak,
      lastActiveDate: data.lastActiveDate,
      freezeUsedWeek: data.freezeUsedWeek,
    },
  });
}

/** XP ledger rows per reason for one learner (feeds the badge rules). */
export async function countXpEventsByReason(
  db: DbClient,
  userId: string,
): Promise<Partial<Record<XpReason, number>>> {
  const rows = await db.xpEvent.groupBy({
    by: ["reason"],
    where: { userId },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.reason, r._count._all]));
}
