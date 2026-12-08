import type { GamificationSummary, Reward } from "@sankofa/contracts";
import { SLOGAN } from "../../theme/tokens";
import { LEVEL_NAMES } from "../format";

/** Streak lengths worth a shareable card. */
export const STREAK_MILESTONES = [7, 30, 100, 365] as const;

export type Milestone =
  | { kind: "LEVEL_UP"; headline: string; detail: string; stat: string; statLabel: string }
  | { kind: "STREAK"; headline: string; detail: string; stat: string; statLabel: string }
  | { kind: "PROGRESS"; headline: string; detail: string; stat: string; statLabel: string };

function levelUp(s: GamificationSummary): Milestone {
  const name = LEVEL_NAMES[s.level.title];
  return {
    kind: "LEVEL_UP",
    headline: `I just became a ${name}`,
    detail: `Level ${s.level.number} on Sankofa, with ${s.totalXp.toLocaleString("en-GB")} XP earned learning business one card at a time.`,
    stat: name,
    statLabel: `Level ${s.level.number}`,
  };
}

function streak(days: number): Milestone {
  return {
    kind: "STREAK",
    headline: `${days} days in a row`,
    detail: `I've learned something for my business every day for ${days} days on Sankofa.`,
    stat: String(days),
    statLabel: "day streak",
  };
}

/**
 * The milestone a reward earns, if any. A level-up wins over a streak milestone
 * when both land on the same action, so the learner sees one card at a time.
 */
export function milestoneForReward(reward: Reward): Milestone | null {
  if (reward.leveledUp) return levelUp(reward.summary);
  const days = reward.summary.currentStreak;
  if (reward.streakExtended && (STREAK_MILESTONES as readonly number[]).includes(days)) {
    return streak(days);
  }
  return null;
}

/** "Share my progress" card for the Me screen, available at any time. */
export function progressMilestone(s: GamificationSummary): Milestone {
  const name = LEVEL_NAMES[s.level.title];
  const streakLine = s.currentStreak > 1 ? ` and a ${s.currentStreak}-day learning streak` : "";
  return {
    kind: "PROGRESS",
    headline: `I'm a ${name} on Sankofa`,
    detail: `${s.totalXp.toLocaleString("en-GB")} XP${streakLine}, learning to grow my business.`,
    stat: name,
    statLabel: `Level ${s.level.number}`,
  };
}

/** Caption that travels with the image (WhatsApp, Instagram, SMS). */
export function milestoneShareText(m: Milestone): string {
  return `${m.headline}! ${m.detail}\n\n${SLOGAN} — Sankofa`;
}
