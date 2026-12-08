/**
 * Pure reminder planning (no Expo imports, unit-tested).
 * MVP rules: a daily reminder at the learner's chosen time, plus an 8 PM
 * "streak at risk" nudge only on days the goal isn't met. At most 2 a day,
 * both toggleable in Settings.
 */

export const STREAK_RISK_HOUR = 20;

export type PlannedReminder =
  | { id: "daily"; kind: "daily"; hour: number; minute: number; title: string; body: string }
  | { id: "streak-risk"; kind: "date"; date: Date; title: string; body: string };

export interface ReminderInputs {
  dailyReminderEnabled: boolean;
  streakReminderEnabled: boolean;
  /** "HH:mm" local, or null if never chosen. */
  reminderTime: string | null;
  goalMetToday: boolean;
  currentStreak: number;
  now: Date;
}

function at(base: Date, dayOffset: number, hour: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
}

export function planReminders(input: ReminderInputs): PlannedReminder[] {
  const plan: PlannedReminder[] = [];

  if (input.dailyReminderEnabled && input.reminderTime) {
    const [h, m] = input.reminderTime.split(":").map(Number);
    if (Number.isInteger(h) && Number.isInteger(m)) {
      plan.push({
        id: "daily",
        kind: "daily",
        hour: h as number,
        minute: m as number,
        title: "Your daily Sankofa",
        body: "A few minutes today. Learn it, then build it.",
      });
    }
  }

  if (input.streakReminderEnabled) {
    // Today at 8 PM if the goal is still open and 8 PM is ahead; otherwise tomorrow
    // (if they don't open the app tomorrow, the goal is unmet, so the nudge is right).
    const today = at(input.now, 0, STREAK_RISK_HOUR);
    const useToday = !input.goalMetToday && today.getTime() > input.now.getTime();
    plan.push({
      id: "streak-risk",
      kind: "date",
      date: useToday ? today : at(input.now, 1, STREAK_RISK_HOUR),
      title: "Keep your streak alive",
      body:
        input.currentStreak > 0
          ? `You're on a ${input.currentStreak}-day streak. One card keeps it going.`
          : "One short card today starts your streak.",
    });
  }

  return plan;
}
