import { describe, expect, it } from "vitest";
import { addDays, buildScheduleDays, dayKey } from "./schedule.domain";

describe("schedule calendar", () => {
  it("steps across months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(dayKey(new Date("2026-12-08T23:59:59Z"))).toBe("2026-12-08");
  });

  it("puts cards on their day in time order and flags days with no Daily Pulse", () => {
    const days = buildScheduleDays(
      [
        { id: "b", type: "SKILL_BITE" as const, publishedAt: new Date("2026-12-08T12:00:00Z") },
        { id: "a", type: "DAILY_PULSE" as const, publishedAt: new Date("2026-12-08T06:00:00Z") },
        { id: "c", type: "QUIZ" as const, publishedAt: new Date("2026-12-09T06:00:00Z") },
        { id: "x", type: "QUIZ" as const, publishedAt: new Date("2026-12-20T06:00:00Z") },
      ],
      "2026-12-08",
      3,
    );
    expect(days.map((d) => d.date)).toEqual(["2026-12-08", "2026-12-09", "2026-12-10"]);
    expect(days[0]!.items.map((i) => i.id)).toEqual(["a", "b"]);
    expect(days.map((d) => d.missingDailyPulse)).toEqual([false, true, true]);
  });
});
