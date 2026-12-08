import type { Badge, BadgeId, XpReason } from "@sankofa/contracts";

/** What badges are measured from: XP ledger counts by reason and the longest streak. */
export interface BadgeFacts {
  xpEventCounts: Partial<Record<XpReason, number>>;
  longestStreak: number;
}

interface BadgeRule {
  id: BadgeId;
  name: string;
  description: string;
  target: number;
  measure: (f: BadgeFacts) => number;
}

const count = (f: BadgeFacts, ...reasons: XpReason[]) =>
  reasons.reduce((sum, r) => sum + (f.xpEventCounts[r] ?? 0), 0);

/** Display order on Me: the first ones are reachable in week one. */
export const BADGE_RULES: readonly BadgeRule[] = [
  {
    id: "FIRST_WIN",
    name: "First win",
    description: "Earn your first XP.",
    target: 1,
    measure: (f) =>
      count(
        f,
        "SKILL_BITE_COMPLETED",
        "QUIZ_CORRECT",
        "QUIZ_CORRECT_FIRST_TRY",
        "DILEMMA_ANSWERED",
        "DAILY_GOAL_MET",
      ),
  },
  {
    id: "STREAK_7",
    name: "One-week streak",
    description: "Learn 7 days in a row.",
    target: 7,
    measure: (f) => f.longestStreak,
  },
  {
    id: "GOAL_GETTER",
    name: "Goal getter",
    description: "Meet your daily goal on 7 days.",
    target: 7,
    measure: (f) => count(f, "DAILY_GOAL_MET"),
  },
  {
    id: "SKILL_BUILDER",
    name: "Skill builder",
    description: "Finish 10 Skill Bites.",
    target: 10,
    measure: (f) => count(f, "SKILL_BITE_COMPLETED"),
  },
  {
    id: "SHARP_MIND",
    name: "Sharp mind",
    description: "Get 10 quiz questions right first time.",
    target: 10,
    measure: (f) => count(f, "QUIZ_CORRECT_FIRST_TRY"),
  },
  {
    id: "DECISION_MAKER",
    name: "Decision maker",
    description: "Answer 5 “What would you do?” cards.",
    target: 5,
    measure: (f) => count(f, "DILEMMA_ANSWERED"),
  },
  {
    id: "STREAK_30",
    name: "Monthly habit",
    description: "Learn 30 days in a row.",
    target: 30,
    measure: (f) => f.longestStreak,
  },
];

export function evaluateBadges(facts: BadgeFacts): Badge[] {
  return BADGE_RULES.map((rule) => {
    const value = Math.max(0, rule.measure(facts));
    return {
      id: rule.id,
      name: rule.name,
      description: rule.description,
      earned: value >= rule.target,
      current: Math.min(value, rule.target),
      target: rule.target,
    };
  });
}
