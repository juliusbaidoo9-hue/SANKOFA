import type { GamificationSummary, Reward, XpReason } from "@sankofa/contracts";
import type { DbClient } from "@/infrastructure/database/types";
import {
  applyActivity,
  crossesDailyGoal,
  goalSeconds,
  isFreezeAvailable,
  levelForXp,
  toLocalDate,
  visibleStreak,
  XP_RULES,
  type StreakState,
} from "./gamification.domain";
import {
  ensureGamificationProfile,
  findDailyActivity,
  insertXpEventIfNew,
  updateGamificationProfile,
  upsertDailyActivity,
} from "./gamification.repository";

export interface LearnerContext {
  userId: string;
  timeZone: string;
  dailyGoalMinutes: number | null;
}

export interface PendingAward {
  reason: XpReason;
  amount: number;
  /** Idempotency key, e.g. "card:<id>" or "quiz:<id>". */
  sourceKey: string;
}

function buildSummary(
  profile: StreakState & { totalXp: number },
  today: string,
  activity: { xpEarned: number; secondsLearned: number; goalMet: boolean } | null,
  dailyGoalMinutes: number | null,
): GamificationSummary {
  return {
    totalXp: profile.totalXp,
    level: levelForXp(profile.totalXp),
    currentStreak: visibleStreak(profile, today),
    longestStreak: profile.longestStreak,
    streakFreezeAvailable: isFreezeAvailable(profile, today),
    today: {
      date: today,
      xpEarned: activity?.xpEarned ?? 0,
      secondsLearned: activity?.secondsLearned ?? 0,
      goalSeconds: goalSeconds(dailyGoalMinutes),
      goalMet: activity?.goalMet ?? false,
    },
  };
}

export async function getGamificationSummary(
  db: DbClient,
  learner: LearnerContext,
  now: Date = new Date(),
): Promise<GamificationSummary> {
  const today = toLocalDate(now, learner.timeZone);
  const [profile, activity] = await Promise.all([
    ensureGamificationProfile(db, learner.userId),
    findDailyActivity(db, learner.userId, today),
  ]);
  return buildSummary(profile, today, activity, learner.dailyGoalMinutes);
}

/**
 * Records learning progress inside the caller's transaction:
 * XP ledger rows (idempotent), today's activity, the daily-goal bonus, the streak,
 * and the materialised totals. Must be called with a transaction client.
 */
export async function recordProgress(
  tx: DbClient,
  learner: LearnerContext,
  input: { awards: PendingAward[]; secondsLearned: number },
  now: Date = new Date(),
): Promise<Reward> {
  const today = toLocalDate(now, learner.timeZone);
  const profile = await ensureGamificationProfile(tx, learner.userId);
  const before = await findDailyActivity(tx, learner.userId, today);

  const granted: { reason: XpReason; amount: number }[] = [];
  for (const award of input.awards) {
    const isNew = await insertXpEventIfNew(tx, {
      userId: learner.userId,
      reason: award.reason,
      amount: award.amount,
      sourceKey: award.sourceKey,
      localDate: today,
    });
    if (isNew) granted.push({ reason: award.reason, amount: award.amount });
  }

  const goal = goalSeconds(learner.dailyGoalMinutes);
  const seconds = Math.max(0, Math.floor(input.secondsLearned));
  if (crossesDailyGoal(before?.secondsLearned ?? 0, seconds, goal, before?.goalMet ?? false)) {
    const isNew = await insertXpEventIfNew(tx, {
      userId: learner.userId,
      reason: "DAILY_GOAL_MET",
      amount: XP_RULES.DAILY_GOAL_MET,
      sourceKey: `daily-goal:${today}`,
      localDate: today,
    });
    if (isNew) granted.push({ reason: "DAILY_GOAL_MET", amount: XP_RULES.DAILY_GOAL_MET });
  }

  const xpAwarded = granted.reduce((sum, g) => sum + g.amount, 0);
  const goalMetNow = granted.some((g) => g.reason === "DAILY_GOAL_MET");
  const isActive = seconds > 0 || xpAwarded > 0;

  const activity =
    isActive || goalMetNow
      ? await upsertDailyActivity(tx, {
          userId: learner.userId,
          localDate: today,
          addSeconds: seconds,
          addXp: xpAwarded,
          goalMet: goalMetNow,
        })
      : before;

  const streak = isActive
    ? applyActivity(profile, today)
    : { state: profile as StreakState, extended: false, freezeUsed: false };

  const updated =
    isActive || xpAwarded > 0
      ? await updateGamificationProfile(tx, learner.userId, {
          addXp: xpAwarded,
          currentStreak: streak.state.currentStreak,
          longestStreak: streak.state.longestStreak,
          lastActiveDate: streak.state.lastActiveDate,
          freezeUsedWeek: streak.state.freezeUsedWeek,
        })
      : profile;

  return {
    xpAwarded,
    awards: granted,
    leveledUp: levelForXp(updated.totalXp).number > levelForXp(profile.totalXp).number,
    streakExtended: streak.extended,
    streakFreezeUsed: streak.freezeUsed,
    summary: buildSummary(updated, today, activity, learner.dailyGoalMinutes),
  };
}
