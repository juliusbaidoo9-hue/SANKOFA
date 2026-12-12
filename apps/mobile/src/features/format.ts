import type { FeedCard, LevelTitle, Reward } from "@sankofa/contracts";

/** Learner-facing names for card types (feed eyebrow, saved list). */
export const CARD_TYPE_NAMES: Record<FeedCard["type"], string> = {
  DAILY_PULSE: "Daily pulse",
  SKILL_BITE: "Skill bite",
  FRAMEWORK: "Framework",
  QUIZ: "Quiz",
  DILEMMA: "What would you do?",
  STORY_TRAILER: "Story",
};

export const LEVEL_NAMES: Record<LevelTitle, string> = {
  HUSTLER: "Hustler",
  OPERATOR: "Operator",
  BUILDER: "Builder",
  TYCOON: "Tycoon",
  LEGEND: "Legend",
};

export function streakLabel(days: number): string {
  if (days <= 0) return "No streak yet";
  return days === 1 ? "1-day streak" : `${days}-day streak`;
}

/** Short celebration line for a reward, or null when nothing worth showing happened. */
export function rewardMessage(reward: Reward): string | null {
  const parts: string[] = [];
  if (reward.xpAwarded > 0) parts.push(`+${reward.xpAwarded} XP`);
  if (reward.awards.some((a) => a.reason === "DAILY_GOAL_MET")) parts.push("Daily goal met");
  if (reward.leveledUp) parts.push(`Level up: ${LEVEL_NAMES[reward.summary.level.title]}`);
  if (reward.streakFreezeUsed) parts.push("Streak freeze saved your streak");
  else if (reward.streakExtended) parts.push(streakLabel(reward.summary.currentStreak));
  return parts.length ? parts.join(" · ") : null;
}

/** Share text that reads well in WhatsApp. */
export function shareText(title: string, line: string): string {
  return `${title}\n\n${line}\n\nLearn it. Build it. Your pocket MBA. — Sankofa`;
}

export function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Accra";
  } catch {
    return "Africa/Accra";
  }
}
