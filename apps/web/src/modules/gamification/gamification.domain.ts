import type { LevelProgress, LevelTitle, XpReason } from "@sankofa/contracts";

/**
 * Pure gamification rules (no Prisma, no Next.js).
 * XP amounts and level thresholds come from the MVP scope document.
 */

export const XP_RULES = {
  SKILL_BITE_COMPLETED: 10,
  QUIZ_CORRECT: 5,
  QUIZ_CORRECT_FIRST_TRY: 10,
  DILEMMA_ANSWERED: 15,
  DAILY_GOAL_MET: 20,
} as const satisfies Record<XpReason, number>;

export const LEVELS: readonly { title: LevelTitle; threshold: number }[] = [
  { title: "HUSTLER", threshold: 0 },
  { title: "OPERATOR", threshold: 500 },
  { title: "BUILDER", threshold: 1_500 },
  { title: "TYCOON", threshold: 4_000 },
  { title: "LEGEND", threshold: 10_000 },
];

export function levelForXp(totalXp: number): LevelProgress {
  const xp = Math.max(0, Math.floor(totalXp));
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (xp >= LEVELS[i]!.threshold) index = i;
  }
  const current = LEVELS[index]!;
  const next = LEVELS[index + 1] ?? null;
  const progress = next
    ? Math.min(1, (xp - current.threshold) / (next.threshold - current.threshold))
    : 1;

  return {
    title: current.title,
    number: index + 1,
    currentThreshold: current.threshold,
    nextTitle: next?.title ?? null,
    nextThreshold: next?.threshold ?? null,
    progress,
  };
}

/** Quiz XP: +10 if right on the first try, +5 if right on a later try, nothing if wrong. */
export function quizAward(
  isCorrect: boolean,
  attemptNumber: number,
): { reason: XpReason; amount: number } | null {
  if (!isCorrect) return null;
  return attemptNumber === 1
    ? { reason: "QUIZ_CORRECT_FIRST_TRY", amount: XP_RULES.QUIZ_CORRECT_FIRST_TRY }
    : { reason: "QUIZ_CORRECT", amount: XP_RULES.QUIZ_CORRECT };
}

/* ---------------- Calendar helpers (local dates as YYYY-MM-DD strings) ---------------- */

export type LocalDate = string;

/** The calendar date of `instant` in the IANA `timeZone`. */
export function toLocalDate(instant: Date, timeZone: string): LocalDate {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function parseLocalDate(date: LocalDate): Date {
  return new Date(`${date}T00:00:00.000Z`);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const d = parseLocalDate(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((parseLocalDate(to).getTime() - parseLocalDate(from).getTime()) / 86_400_000);
}

/** ISO-8601 week key, e.g. "2026-W50". Weeks start on Monday. */
export function isoWeek(date: LocalDate): string {
  const d = parseLocalDate(date);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/* ---------------- Streaks ---------------- */

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: LocalDate | null;
  /** ISO week in which the weekly free streak freeze was last used. */
  freezeUsedWeek: string | null;
}

export interface StreakUpdate {
  state: StreakState;
  extended: boolean;
  freezeUsed: boolean;
}

/**
 * Applies a day of learning activity on `today`.
 * - Same day: no change.
 * - Next day: streak +1.
 * - Exactly one missed day: covered by the free weekly freeze if the missed
 *   day's week has not used it yet; otherwise the streak restarts at 1.
 * - Longer gaps restart the streak at 1.
 */
export function applyActivity(state: StreakState, today: LocalDate): StreakUpdate {
  if (state.lastActiveDate === today) {
    return { state, extended: false, freezeUsed: false };
  }

  let current = 1;
  let freezeUsedWeek = state.freezeUsedWeek;
  let freezeUsed = false;

  if (state.lastActiveDate) {
    const gap = daysBetween(state.lastActiveDate, today);
    if (gap < 0) {
      // Clock or time-zone moved backwards: never punish, never double count.
      return { state, extended: false, freezeUsed: false };
    }
    if (gap === 1) {
      current = state.currentStreak + 1;
    } else if (gap === 2) {
      const missedWeek = isoWeek(addDays(today, -1));
      if (state.freezeUsedWeek !== missedWeek && state.currentStreak > 0) {
        current = state.currentStreak + 1;
        freezeUsedWeek = missedWeek;
        freezeUsed = true;
      }
    }
  }

  return {
    state: {
      currentStreak: current,
      longestStreak: Math.max(state.longestStreak, current),
      lastActiveDate: today,
      freezeUsedWeek,
    },
    extended: true,
    freezeUsed,
  };
}

/**
 * Streak as the learner should see it today: still alive if they were active
 * today or yesterday, or the day before yesterday with a freeze still available.
 */
export function visibleStreak(state: StreakState, today: LocalDate): number {
  if (!state.lastActiveDate) return 0;
  const gap = daysBetween(state.lastActiveDate, today);
  if (gap <= 1) return state.currentStreak;
  if (gap === 2 && state.freezeUsedWeek !== isoWeek(addDays(today, -1))) {
    return state.currentStreak;
  }
  return 0;
}

export function isFreezeAvailable(state: StreakState, today: LocalDate): boolean {
  return state.freezeUsedWeek !== isoWeek(today);
}

/* ---------------- Daily goal ---------------- */

export const DEFAULT_DAILY_GOAL_MINUTES = 5;

export function goalSeconds(dailyGoalMinutes: number | null | undefined): number {
  return (dailyGoalMinutes ?? DEFAULT_DAILY_GOAL_MINUTES) * 60;
}

/** True only on the update that crosses the goal, so the +20 bonus is paid once a day. */
export function crossesDailyGoal(
  previousSeconds: number,
  addedSeconds: number,
  goal: number,
  alreadyMet: boolean,
): boolean {
  return !alreadyMet && previousSeconds + addedSeconds >= goal;
}
