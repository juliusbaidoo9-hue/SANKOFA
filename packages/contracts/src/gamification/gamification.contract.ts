import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";

/** Named levels from the MVP spec, ordered by XP threshold. */
export const LevelTitleSchema = z.enum(["HUSTLER", "OPERATOR", "BUILDER", "TYCOON", "LEGEND"]);
export type LevelTitle = z.infer<typeof LevelTitleSchema>;

export const XpReasonSchema = z.enum([
  "SKILL_BITE_COMPLETED",
  "QUIZ_CORRECT",
  "QUIZ_CORRECT_FIRST_TRY",
  "DILEMMA_ANSWERED",
  "DAILY_GOAL_MET",
]);
export type XpReason = z.infer<typeof XpReasonSchema>;

export const LevelProgressSchema = z.object({
  title: LevelTitleSchema,
  /** 1-based level number. */
  number: z.number().int().min(1),
  currentThreshold: z.number().int().min(0),
  /** Null once the top level is reached. */
  nextTitle: LevelTitleSchema.nullable(),
  nextThreshold: z.number().int().nullable(),
  /** 0..1 progress towards the next level. */
  progress: z.number().min(0).max(1),
});
export type LevelProgress = z.infer<typeof LevelProgressSchema>;

export const GamificationSummarySchema = z.object({
  totalXp: z.number().int().min(0),
  level: LevelProgressSchema,
  currentStreak: z.number().int().min(0),
  longestStreak: z.number().int().min(0),
  /** True when this week's free streak freeze has not been used yet. */
  streakFreezeAvailable: z.boolean(),
  today: z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    xpEarned: z.number().int().min(0),
    secondsLearned: z.number().int().min(0),
    goalSeconds: z.number().int().min(0),
    goalMet: z.boolean(),
  }),
});
export type GamificationSummary = z.infer<typeof GamificationSummarySchema>;
export const GamificationSummaryResponseSchema = createApiSuccessSchema(GamificationSummarySchema);

/** Returned by any action that can award XP, so the client can celebrate. */
export const RewardSchema = z.object({
  xpAwarded: z.number().int().min(0),
  awards: z.array(z.object({ reason: XpReasonSchema, amount: z.number().int() })),
  leveledUp: z.boolean(),
  streakExtended: z.boolean(),
  streakFreezeUsed: z.boolean(),
  summary: GamificationSummarySchema,
});
export type Reward = z.infer<typeof RewardSchema>;

/**
 * Badges earned on Me. Each one is derived from the XP ledger or the longest
 * streak, which never go down, so a badge once earned stays earned.
 */
export const BadgeIdSchema = z.enum([
  "FIRST_WIN",
  "STREAK_7",
  "STREAK_30",
  "SKILL_BUILDER",
  "SHARP_MIND",
  "DECISION_MAKER",
  "GOAL_GETTER",
]);
export type BadgeId = z.infer<typeof BadgeIdSchema>;

export const BadgeSchema = z.object({
  id: BadgeIdSchema,
  name: z.string(),
  description: z.string(),
  earned: z.boolean(),
  /** Progress towards the badge, capped at target once earned. */
  current: z.number().int().min(0),
  target: z.number().int().positive(),
});
export type Badge = z.infer<typeof BadgeSchema>;

export const BadgeListSchema = z.object({ badges: z.array(BadgeSchema) });
export type BadgeList = z.infer<typeof BadgeListSchema>;
export const BadgeListResponseSchema = createApiSuccessSchema(BadgeListSchema);
