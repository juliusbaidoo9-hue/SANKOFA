import { describe, expect, it } from "vitest";
import type { GamificationSummary, Reward } from "@sankofa/contracts";
import { milestoneForReward, milestoneShareText, progressMilestone } from "./milestone";

const summary = (over: Partial<GamificationSummary> = {}): GamificationSummary => ({
  totalXp: 1520,
  level: {
    title: "BUILDER",
    number: 3,
    currentThreshold: 1500,
    nextTitle: "TYCOON",
    nextThreshold: 4000,
    progress: 0.01,
  },
  currentStreak: 3,
  longestStreak: 3,
  streakFreezeAvailable: true,
  today: {
    date: "2026-12-08",
    xpEarned: 20,
    secondsLearned: 120,
    goalSeconds: 300,
    goalMet: false,
  },
  ...over,
});

const reward = (over: Partial<Reward> = {}): Reward => ({
  xpAwarded: 10,
  awards: [{ reason: "SKILL_BITE_COMPLETED", amount: 10 }],
  leveledUp: false,
  streakExtended: false,
  streakFreezeUsed: false,
  summary: summary(),
  ...over,
});

describe("milestoneForReward", () => {
  it("returns nothing for an ordinary reward", () => {
    expect(milestoneForReward(reward())).toBeNull();
  });

  it("celebrates a level-up with the new level name", () => {
    const m = milestoneForReward(reward({ leveledUp: true }));
    expect(m?.kind).toBe("LEVEL_UP");
    expect(m?.headline).toBe("I just became a Builder");
    expect(m?.detail).toContain("1,520 XP");
  });

  it("celebrates streak milestones only on the day they are reached", () => {
    const at7 = reward({ streakExtended: true, summary: summary({ currentStreak: 7 }) });
    expect(milestoneForReward(at7)?.kind).toBe("STREAK");
    const at8 = reward({ streakExtended: true, summary: summary({ currentStreak: 8 }) });
    expect(milestoneForReward(at8)).toBeNull();
    const notExtended = reward({ summary: summary({ currentStreak: 7 }) });
    expect(milestoneForReward(notExtended)).toBeNull();
  });

  it("prefers the level-up when both happen at once", () => {
    const both = reward({
      leveledUp: true,
      streakExtended: true,
      summary: summary({ currentStreak: 30 }),
    });
    expect(milestoneForReward(both)?.kind).toBe("LEVEL_UP");
  });
});

describe("progressMilestone", () => {
  it("mentions the streak only when there is one", () => {
    expect(progressMilestone(summary()).detail).toContain("3-day learning streak");
    expect(progressMilestone(summary({ currentStreak: 0 })).detail).not.toContain("streak");
  });
});

describe("milestoneShareText", () => {
  it("ends with the slogan", () => {
    const text = milestoneShareText(progressMilestone(summary()));
    expect(text).toMatch(/Learn it\. Build it\. Your pocket MBA\. — Sankofa$/);
  });
});
