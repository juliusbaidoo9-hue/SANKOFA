import { describe, expect, it } from "vitest";
import { BadgeSchema } from "@sankofa/contracts";
import { BADGE_RULES, evaluateBadges } from "./badges.domain";

describe("evaluateBadges", () => {
  it("returns every badge, unearned, for a brand-new learner", () => {
    const badges = evaluateBadges({ xpEventCounts: {}, longestStreak: 0 });
    expect(badges.map((b) => b.id)).toEqual(BADGE_RULES.map((r) => r.id));
    expect(badges.every((b) => !b.earned && b.current === 0)).toBe(true);
    for (const b of badges) expect(BadgeSchema.parse(b)).toEqual(b);
  });

  it("awards First win for any XP", () => {
    const [first] = evaluateBadges({ xpEventCounts: { QUIZ_CORRECT: 1 }, longestStreak: 0 });
    expect(first).toMatchObject({ id: "FIRST_WIN", earned: true, current: 1 });
  });

  it("uses the longest streak, so a broken streak keeps its badge", () => {
    const badges = evaluateBadges({ xpEventCounts: {}, longestStreak: 9 });
    expect(badges.find((b) => b.id === "STREAK_7")).toMatchObject({ earned: true, current: 7 });
    expect(badges.find((b) => b.id === "STREAK_30")).toMatchObject({ earned: false, current: 9 });
  });

  it("counts ledger rows by reason and caps progress at the target", () => {
    const badges = evaluateBadges({
      xpEventCounts: { SKILL_BITE_COMPLETED: 14, QUIZ_CORRECT_FIRST_TRY: 3, DILEMMA_ANSWERED: 5 },
      longestStreak: 2,
    });
    expect(badges.find((b) => b.id === "SKILL_BUILDER")).toMatchObject({
      earned: true,
      current: 10,
    });
    expect(badges.find((b) => b.id === "SHARP_MIND")).toMatchObject({ earned: false, current: 3 });
    expect(badges.find((b) => b.id === "DECISION_MAKER")).toMatchObject({ earned: true });
  });
});
