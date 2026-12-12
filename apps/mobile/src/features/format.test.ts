import { describe, expect, it } from "vitest";
import type { Reward } from "@sankofa/contracts";
import { CARD_TYPE_NAMES, rewardMessage, streakLabel } from "./format";

const summary: Reward["summary"] = {
  totalXp: 510,
  level: {
    title: "OPERATOR",
    number: 2,
    currentThreshold: 500,
    nextTitle: "BUILDER",
    nextThreshold: 1500,
    progress: 0.01,
  },
  currentStreak: 3,
  longestStreak: 3,
  streakFreezeAvailable: true,
  today: { date: "2026-12-08", xpEarned: 30, secondsLearned: 300, goalSeconds: 300, goalMet: true },
};

describe("reward copy", () => {
  it("summarises XP, goal, level-up and streak", () => {
    expect(
      rewardMessage({
        xpAwarded: 30,
        awards: [
          { reason: "SKILL_BITE_COMPLETED", amount: 10 },
          { reason: "DAILY_GOAL_MET", amount: 20 },
        ],
        leveledUp: true,
        streakExtended: true,
        streakFreezeUsed: false,
        summary,
      }),
    ).toBe("+30 XP · Daily goal met · Level up: Operator · 3-day streak");
  });

  it("returns null when nothing happened", () => {
    expect(
      rewardMessage({
        xpAwarded: 0,
        awards: [],
        leveledUp: false,
        streakExtended: false,
        streakFreezeUsed: false,
        summary,
      }),
    ).toBeNull();
  });

  it("labels streaks", () => {
    expect(streakLabel(0)).toBe("No streak yet");
    expect(streakLabel(1)).toBe("1-day streak");
  });
});

describe("card type names", () => {
  it("uses learner-facing names, not raw enum values", () => {
    expect(CARD_TYPE_NAMES.STORY_TRAILER).toBe("Story");
    expect(CARD_TYPE_NAMES.SKILL_BITE).toBe("Skill bite");
    for (const name of Object.values(CARD_TYPE_NAMES)) expect(name).not.toMatch(/_/);
  });
});
