import { describe, expect, it } from "vitest";
import {
  addDays,
  applyActivity,
  crossesDailyGoal,
  isoWeek,
  levelForXp,
  quizAward,
  toLocalDate,
  visibleStreak,
  type StreakState,
} from "./gamification.domain";

const fresh: StreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  freezeUsedWeek: null,
};

describe("levels", () => {
  it.each([
    [0, "HUSTLER", 1],
    [499, "HUSTLER", 1],
    [500, "OPERATOR", 2],
    [1_499, "OPERATOR", 2],
    [1_500, "BUILDER", 3],
    [4_000, "TYCOON", 4],
    [10_000, "LEGEND", 5],
    [250_000, "LEGEND", 5],
  ] as const)("%i XP is %s", (xp, title, number) => {
    const level = levelForXp(xp);
    expect(level.title).toBe(title);
    expect(level.number).toBe(number);
  });

  it("reports progress to the next level and caps at Legend", () => {
    expect(levelForXp(250).progress).toBeCloseTo(0.5);
    expect(levelForXp(1_000).nextTitle).toBe("BUILDER");
    expect(levelForXp(12_000)).toMatchObject({ nextTitle: null, nextThreshold: null, progress: 1 });
  });
});

describe("quiz XP", () => {
  it("pays +10 on first try, +5 later, 0 when wrong", () => {
    expect(quizAward(true, 1)).toEqual({ reason: "QUIZ_CORRECT_FIRST_TRY", amount: 10 });
    expect(quizAward(true, 2)).toEqual({ reason: "QUIZ_CORRECT", amount: 5 });
    expect(quizAward(false, 1)).toBeNull();
  });
});

describe("calendar helpers", () => {
  it("computes local dates in the user's time zone", () => {
    const instant = new Date("2026-12-08T23:30:00Z");
    expect(toLocalDate(instant, "Africa/Accra")).toBe("2026-12-08");
    expect(toLocalDate(instant, "Africa/Lagos")).toBe("2026-12-09");
  });

  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("builds ISO week keys with Monday starts", () => {
    expect(isoWeek("2026-12-07")).toBe("2026-W50"); // Monday
    expect(isoWeek("2026-12-13")).toBe("2026-W50"); // Sunday
    expect(isoWeek("2026-12-14")).toBe("2026-W51");
    expect(isoWeek("2027-01-01")).toBe("2026-W53");
  });
});

describe("streaks", () => {
  it("starts at 1 and counts once per day", () => {
    const day1 = applyActivity(fresh, "2026-12-08");
    expect(day1).toMatchObject({ extended: true, state: { currentStreak: 1, longestStreak: 1 } });
    const again = applyActivity(day1.state, "2026-12-08");
    expect(again.extended).toBe(false);
    expect(again.state.currentStreak).toBe(1);
  });

  it("extends on consecutive days", () => {
    let s = applyActivity(fresh, "2026-12-08").state;
    s = applyActivity(s, "2026-12-09").state;
    s = applyActivity(s, "2026-12-10").state;
    expect(s.currentStreak).toBe(3);
    expect(s.longestStreak).toBe(3);
  });

  it("uses the weekly freeze for a single missed day, only once per week", () => {
    let s = applyActivity(fresh, "2026-12-07").state; // Mon
    const skipTue = applyActivity(s, "2026-12-09"); // Wed, missed Tue
    expect(skipTue.freezeUsed).toBe(true);
    expect(skipTue.state.currentStreak).toBe(2);
    expect(skipTue.state.freezeUsedWeek).toBe("2026-W50");
    s = skipTue.state;
    const skipThu = applyActivity(s, "2026-12-11"); // Fri, missed Thu: freeze already used
    expect(skipThu.freezeUsed).toBe(false);
    expect(skipThu.state.currentStreak).toBe(1);
    expect(skipThu.state.longestStreak).toBe(2);
  });

  it("refills the freeze in a new week", () => {
    const s: StreakState = {
      currentStreak: 5,
      longestStreak: 5,
      lastActiveDate: "2026-12-13",
      freezeUsedWeek: "2026-W50",
    };
    const r = applyActivity(s, "2026-12-15"); // missed Mon 14th, week 51
    expect(r.freezeUsed).toBe(true);
    expect(r.state.currentStreak).toBe(6);
  });

  it("resets after two or more missed days and ignores clocks moving backwards", () => {
    const s = applyActivity(fresh, "2026-12-01").state;
    expect(applyActivity(s, "2026-12-05").state.currentStreak).toBe(1);
    expect(applyActivity(s, "2026-11-30").extended).toBe(false);
  });

  it("shows a broken streak as 0 without needing a write", () => {
    const s: StreakState = {
      currentStreak: 4,
      longestStreak: 4,
      lastActiveDate: "2026-12-05",
      freezeUsedWeek: null,
    };
    expect(visibleStreak(s, "2026-12-06")).toBe(4);
    expect(visibleStreak(s, "2026-12-07")).toBe(4); // freeze can still cover the 6th
    expect(visibleStreak(s, "2026-12-08")).toBe(0);
  });
});

describe("daily goal", () => {
  it("pays the bonus only on the update that crosses the goal", () => {
    expect(crossesDailyGoal(240, 60, 300, false)).toBe(true);
    expect(crossesDailyGoal(100, 60, 300, false)).toBe(false);
    expect(crossesDailyGoal(300, 60, 300, true)).toBe(false);
  });
});
