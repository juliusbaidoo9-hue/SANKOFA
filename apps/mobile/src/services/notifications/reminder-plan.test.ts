import { describe, expect, it } from "vitest";
import { planReminders } from "./reminder-plan";

const base = {
  dailyReminderEnabled: true,
  streakReminderEnabled: true,
  reminderTime: "07:30",
  goalMetToday: false,
  currentStreak: 3,
};

describe("planReminders", () => {
  it("plans the daily reminder and today's 8 PM nudge when the goal is open", () => {
    const now = new Date(2026, 11, 8, 10, 0);
    const plan = planReminders({ ...base, now });
    expect(plan).toHaveLength(2);
    expect(plan[0]).toMatchObject({ id: "daily", hour: 7, minute: 30 });
    const risk = plan[1];
    expect(risk?.kind).toBe("date");
    if (risk?.kind === "date") {
      expect(risk.date).toEqual(new Date(2026, 11, 8, 20, 0));
      expect(risk.body).toContain("3-day streak");
    }
  });

  it("moves the nudge to tomorrow once the goal is met or 8 PM has passed", () => {
    for (const input of [
      { ...base, goalMetToday: true, now: new Date(2026, 11, 8, 10, 0) },
      { ...base, now: new Date(2026, 11, 8, 21, 0) },
    ]) {
      const risk = planReminders(input).find((r) => r.id === "streak-risk");
      expect(risk?.kind === "date" && risk.date).toEqual(new Date(2026, 11, 9, 20, 0));
    }
  });

  it("honours the toggles and a missing reminder time", () => {
    const now = new Date(2026, 11, 8, 10, 0);
    expect(
      planReminders({ ...base, dailyReminderEnabled: false, streakReminderEnabled: false, now }),
    ).toEqual([]);
    expect(
      planReminders({ ...base, reminderTime: null, streakReminderEnabled: false, now }),
    ).toEqual([]);
  });

  it("never plans more than 2 a day", () => {
    expect(planReminders({ ...base, now: new Date(2026, 11, 8, 6, 0) }).length).toBeLessThanOrEqual(
      2,
    );
  });
});
