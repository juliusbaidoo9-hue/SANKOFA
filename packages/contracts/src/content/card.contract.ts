import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { WorldSchema } from "../common/worlds";
import { RewardSchema } from "../gamification/gamification.contract";

export const CardTypeSchema = z.enum([
  "DAILY_PULSE",
  "SKILL_BITE",
  "FRAMEWORK",
  "QUIZ",
  "DILEMMA",
  "STORY_TRAILER",
]);
export type CardType = z.infer<typeof CardTypeSchema>;

export const ContentStatusSchema = z.enum([
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED",
]);
export type ContentStatus = z.infer<typeof ContentStatusSchema>;

/* ---------- Type-specific card bodies (stored as JSON, validated on write and read) ---------- */

export const DailyPulseBodySchema = z.object({
  headline: z.string().min(1).max(140),
  text: z.string().min(1).max(600),
  whyItMatters: z.string().min(1).max(300),
});

export const SkillBiteBodySchema = z.object({
  slides: z
    .array(z.object({ heading: z.string().min(1).max(80), text: z.string().min(1).max(400) }))
    .min(3)
    .max(5),
  tryThisToday: z.string().min(1).max(240),
});

export const FrameworkBodySchema = z.object({
  name: z.string().min(1).max(80),
  steps: z
    .array(z.object({ label: z.string().min(1).max(60), text: z.string().min(1).max(240) }))
    .min(2)
    .max(6),
  example: z.string().max(400).optional(),
});

export const QuizBodySchema = z.object({
  intro: z.string().max(300).optional(),
});

export const DilemmaBodySchema = z.object({
  scenario: z.string().min(1).max(500),
  choices: z
    .array(z.object({ text: z.string().min(1).max(140), reveal: z.string().min(1).max(400) }))
    .length(3),
  frameworkTakeaway: z.string().min(1).max(300),
});

export const StoryTrailerBodySchema = z.object({
  hook: z.string().min(1).max(200),
  text: z.string().min(1).max(600),
  mediaUrl: z.string().url().optional(),
});

export const CardBodySchemas = {
  DAILY_PULSE: DailyPulseBodySchema,
  SKILL_BITE: SkillBiteBodySchema,
  FRAMEWORK: FrameworkBodySchema,
  QUIZ: QuizBodySchema,
  DILEMMA: DilemmaBodySchema,
  STORY_TRAILER: StoryTrailerBodySchema,
} as const satisfies Record<CardType, z.ZodTypeAny>;

/** A quiz question as sent to learners: the correct answer is never included. */
export const PublicQuizQuestionSchema = z.object({
  id: z.string().uuid(),
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
  /** Present once the learner has answered this question correctly. */
  answered: z.object({ correctIndex: z.number().int(), explanation: z.string() }).nullable(),
});
export type PublicQuizQuestion = z.infer<typeof PublicQuizQuestionSchema>;

const cardBase = {
  id: z.string().uuid(),
  title: z.string(),
  worlds: z.array(WorldSchema),
  estimatedSeconds: z.number().int().positive(),
  source: z.object({ name: z.string(), url: z.string().url().nullable() }).nullable(),
  disclaimer: z.string().nullable(),
  /**
   * Licensed photo with alt text and credit; null when the card has none.
   * Optional so feeds cached by older app versions still parse.
   */
  image: z.object({ url: z.string(), alt: z.string(), credit: z.string() }).nullable().optional(),
  publishedAt: z.string().datetime(),
  questions: z.array(PublicQuizQuestionSchema),
  viewer: z.object({ liked: z.boolean(), saved: z.boolean(), completed: z.boolean() }).nullable(),
};

export const FeedCardSchema = z.discriminatedUnion("type", [
  z.object({ ...cardBase, type: z.literal("DAILY_PULSE"), body: DailyPulseBodySchema }),
  z.object({ ...cardBase, type: z.literal("SKILL_BITE"), body: SkillBiteBodySchema }),
  z.object({ ...cardBase, type: z.literal("FRAMEWORK"), body: FrameworkBodySchema }),
  z.object({ ...cardBase, type: z.literal("QUIZ"), body: QuizBodySchema }),
  z.object({ ...cardBase, type: z.literal("DILEMMA"), body: DilemmaBodySchema }),
  z.object({ ...cardBase, type: z.literal("STORY_TRAILER"), body: StoryTrailerBodySchema }),
]);
export type FeedCard = z.infer<typeof FeedCardSchema>;

export const FEED_PAGE_SIZE = 10;
export const GUEST_PREVIEW_SIZE = 3;

export const FeedQuerySchema = z.object({ cursor: z.string().min(1).max(200).optional() }).strict();
export type FeedQuery = z.infer<typeof FeedQuerySchema>;

export const FeedPageSchema = z.object({
  cards: z.array(FeedCardSchema),
  /** Opaque cursor for the next page; null when there is nothing more. */
  nextCursor: z.string().nullable(),
  /** True once fresh personalised cards ran out and evergreen cards are being served. */
  caughtUp: z.boolean(),
  /** Index in `cards` where evergreen cards begin on this page, or null if none. */
  evergreenStartIndex: z.number().int().min(0).nullable(),
});
export type FeedPage = z.infer<typeof FeedPageSchema>;
export const FeedResponseSchema = createApiSuccessSchema(FeedPageSchema);

export const CardResponseSchema = createApiSuccessSchema(FeedCardSchema);

/* ---------- Card actions ---------- */

export const CompleteCardRequestSchema = z
  .object({
    /** Required for DILEMMA cards: which of the 3 choices the learner picked. */
    choiceIndex: z.number().int().min(0).max(2).optional(),
  })
  .strict();
export type CompleteCardRequest = z.infer<typeof CompleteCardRequestSchema>;

export const CompleteCardResultSchema = z.object({
  cardId: z.string().uuid(),
  alreadyCompleted: z.boolean(),
  reward: RewardSchema,
});
export type CompleteCardResult = z.infer<typeof CompleteCardResultSchema>;
export const CompleteCardResponseSchema = createApiSuccessSchema(CompleteCardResultSchema);

export const UpdateCardInteractionRequestSchema = z
  .object({ liked: z.boolean().optional(), saved: z.boolean().optional() })
  .strict()
  .refine((v) => v.liked !== undefined || v.saved !== undefined, {
    message: "Provide liked and/or saved.",
  });
export type UpdateCardInteractionRequest = z.infer<typeof UpdateCardInteractionRequestSchema>;

export const CardInteractionSchema = z.object({
  cardId: z.string().uuid(),
  liked: z.boolean(),
  saved: z.boolean(),
  completed: z.boolean(),
});
export type CardInteraction = z.infer<typeof CardInteractionSchema>;
export const CardInteractionResponseSchema = createApiSuccessSchema(CardInteractionSchema);

export const SavedCardsResponseSchema = createApiSuccessSchema(
  z.object({ cards: z.array(FeedCardSchema) }),
);

/* ---------- Quiz answers ---------- */

export const SubmitQuizAnswerRequestSchema = z
  .object({ selectedIndex: z.number().int().min(0).max(3) })
  .strict();
export type SubmitQuizAnswerRequest = z.infer<typeof SubmitQuizAnswerRequestSchema>;

export const QuizAnswerResultSchema = z.object({
  questionId: z.string().uuid(),
  isCorrect: z.boolean(),
  attemptNumber: z.number().int().min(1),
  /**
   * Revealed only once the learner answers correctly, so a wrong first try can
   * still be retried honestly (first-try bonus vs. later correct answer).
   */
  correctIndex: z.number().int().nullable(),
  explanation: z.string().nullable(),
  reward: RewardSchema,
});
export type QuizAnswerResult = z.infer<typeof QuizAnswerResultSchema>;
export const QuizAnswerResponseSchema = createApiSuccessSchema(QuizAnswerResultSchema);

export const UuidParamSchema = z.string().uuid();
