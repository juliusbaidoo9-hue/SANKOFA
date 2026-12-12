import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { UserRoleSchema } from "../common/roles";
import { WorldSchema } from "../common/worlds";
import { CardBodySchemas, CardTypeSchema, ContentStatusSchema } from "../content/card.contract";
import { IndustrySchema } from "../users/user.contract";

/**
 * Admin CMS contracts: card editor, editorial workflow, AI drafts inbox,
 * fact-check verdicts, quiz bank and audit history.
 * Only EDITOR and ADMIN can write; MODERATOR can read.
 */

export const ContentOriginSchema = z.enum(["HUMAN", "AI"]);
export type ContentOrigin = z.infer<typeof ContentOriginSchema>;

export const ContentLevelSchema = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
export type ContentLevel = z.infer<typeof ContentLevelSchema>;

/** STATISTIC needs 2 independent sources; LIVING_PERSON needs a person to verify it. */
export const ClaimKindSchema = z.enum(["STATISTIC", "LIVING_PERSON", "OTHER"]);
export type ClaimKind = z.infer<typeof ClaimKindSchema>;

export const ClaimStatusSchema = z.enum(["UNCHECKED", "VERIFIED", "DISPUTED"]);
export type ClaimStatus = z.infer<typeof ClaimStatusSchema>;

/** Required on every Investment & Banking card (editorial rule 5). */
export const FINANCE_DISCLAIMER = "Educational content, not financial advice.";

/* ---------- Editor input ---------- */

export const AdminQuizQuestionInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    prompt: z.string().trim().min(1).max(300),
    options: z.array(z.string().trim().min(1).max(120)).min(2).max(4),
    correctIndex: z.number().int().min(0).max(3),
    explanation: z.string().trim().min(1).max(400),
  })
  .strict()
  .refine((q) => q.correctIndex < q.options.length, {
    message: "The correct answer must be one of the options.",
    path: ["correctIndex"],
  });
export type AdminQuizQuestionInput = z.infer<typeof AdminQuizQuestionInputSchema>;

export const AdminClaimInputSchema = z
  .object({
    id: z.string().uuid().optional(),
    text: z.string().trim().min(1).max(400),
    kind: ClaimKindSchema,
    sources: z.array(z.string().url().max(500)).max(5).default([]),
  })
  .strict();
export type AdminClaimInput = z.infer<typeof AdminClaimInputSchema>;

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => (v ? v : null));

const cardInputShape = {
  type: CardTypeSchema,
  title: z.string().trim().min(1).max(120),
  /** Validated against the schema for `type`. */
  body: z.unknown(),
  worlds: z.array(WorldSchema).min(1),
  industries: z.array(IndustrySchema).default([]),
  level: ContentLevelSchema.nullable().default(null),
  frameworkTags: z.array(z.string().trim().min(1).max(40)).max(5).default([]),
  estimatedSeconds: z.number().int().min(10).max(600).default(60),
  sourceName: nullableText(120).default(null),
  sourceUrl: z.string().url().max(500).nullable().default(null),
  disclaimer: nullableText(200).default(null),
  /** An image from the media library, shown at the top of the card. */
  imageId: z.string().uuid().nullable().default(null),
  questions: z.array(AdminQuizQuestionInputSchema).max(10).default([]),
  claims: z.array(AdminClaimInputSchema).max(20).default([]),
};

function refineBody(
  value: { type: keyof typeof CardBodySchemas; body?: unknown },
  ctx: z.RefinementCtx,
) {
  const parsed = CardBodySchemas[value.type].safeParse(value.body);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      ctx.addIssue({ ...issue, path: ["body", ...issue.path] });
    }
  }
}

export const AdminCardInputSchema = z
  .object({
    ...cardInputShape,
    isEvergreen: z.boolean().default(false),
    isFirstWin: z.boolean().default(false),
  })
  .strict()
  .superRefine(refineBody);
export type AdminCardInput = z.input<typeof AdminCardInputSchema>;
export type AdminCardInputParsed = z.output<typeof AdminCardInputSchema>;

/** Sent by the AI content pipeline. Lands in the AI drafts inbox as a Draft. */
export const AiDraftInputSchema = z
  .object({
    ...cardInputShape,
    ai: z
      .object({
        model: z.string().trim().min(1).max(100),
        promptVersion: z.string().trim().min(1).max(60),
      })
      .strict(),
    /**
     * Stable id of the item in the sender's system (e.g. a Notion page id).
     * Sending the same externalId again returns the existing card instead of a duplicate.
     */
    externalId: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .superRefine(refineBody);
export type AiDraftInput = z.input<typeof AiDraftInputSchema>;
export type AiDraftInputParsed = z.output<typeof AiDraftInputSchema>;

/* ---------- Workflow ---------- */

export const EditorialActionSchema = z.enum([
  "SUBMIT_FOR_REVIEW",
  "REQUEST_CHANGES",
  "APPROVE",
  "SCHEDULE",
  "PUBLISH_NOW",
  "UNSCHEDULE",
  "BACK_TO_DRAFT",
  "REJECT",
  "ARCHIVE",
  "RESTORE",
]);
export type EditorialAction = z.infer<typeof EditorialActionSchema>;

export const EditorialTransitionRequestSchema = z
  .object({
    action: EditorialActionSchema,
    note: z.string().trim().max(500).optional(),
    /** Required for SCHEDULE; must be in the future. */
    publishAt: z.string().datetime().optional(),
  })
  .strict();
export type EditorialTransitionRequest = z.infer<typeof EditorialTransitionRequestSchema>;

export const ClaimVerdictRequestSchema = z
  .object({
    status: ClaimStatusSchema,
    sources: z.array(z.string().url().max(500)).max(5).optional(),
    note: z.string().trim().max(400).optional(),
  })
  .strict();
export type ClaimVerdictRequest = z.infer<typeof ClaimVerdictRequestSchema>;

/* ---------- Read models ---------- */

export const AdminQuizQuestionSchema = z.object({
  id: z.string().uuid(),
  position: z.number().int(),
  prompt: z.string(),
  options: z.array(z.string()),
  correctIndex: z.number().int(),
  explanation: z.string(),
});
export type AdminQuizQuestion = z.infer<typeof AdminQuizQuestionSchema>;

export const AdminClaimSchema = z.object({
  id: z.string().uuid(),
  position: z.number().int(),
  text: z.string(),
  kind: ClaimKindSchema,
  sources: z.array(z.string()),
  status: ClaimStatusSchema,
  note: z.string().nullable(),
  checkedBy: z.string().nullable(),
  checkedAt: z.string().datetime().nullable(),
});
export type AdminClaim = z.infer<typeof AdminClaimSchema>;

export const PublishReadinessSchema = z.object({
  ready: z.boolean(),
  problems: z.array(z.string()),
});
export type PublishReadiness = z.infer<typeof PublishReadinessSchema>;

export const AdminCardSchema = z.object({
  id: z.string().uuid(),
  type: CardTypeSchema,
  status: ContentStatusSchema,
  /** True for Scheduled cards whose time has come (they are in the feed). */
  isLive: z.boolean(),
  origin: ContentOriginSchema,
  title: z.string(),
  body: z.unknown(),
  worlds: z.array(WorldSchema),
  industries: z.array(IndustrySchema),
  level: ContentLevelSchema.nullable(),
  frameworkTags: z.array(z.string()),
  estimatedSeconds: z.number().int(),
  sourceName: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  disclaimer: z.string().nullable(),
  image: z
    .object({ id: z.string().uuid(), url: z.string(), alt: z.string(), credit: z.string() })
    .nullable(),
  isEvergreen: z.boolean(),
  isFirstWin: z.boolean(),
  publishedAt: z.string().datetime().nullable(),
  reviewNote: z.string().nullable(),
  ai: z.object({ model: z.string(), promptVersion: z.string() }).nullable(),
  questions: z.array(AdminQuizQuestionSchema),
  claims: z.array(AdminClaimSchema),
  readiness: PublishReadinessSchema,
  allowedActions: z.array(EditorialActionSchema),
  editable: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AdminCard = z.infer<typeof AdminCardSchema>;
export const AdminCardResponseSchema = createApiSuccessSchema(AdminCardSchema);

export const AdminCardSummarySchema = z.object({
  id: z.string().uuid(),
  type: CardTypeSchema,
  status: ContentStatusSchema,
  isLive: z.boolean(),
  origin: ContentOriginSchema,
  title: z.string(),
  worlds: z.array(WorldSchema),
  publishedAt: z.string().datetime().nullable(),
  updatedAt: z.string().datetime(),
  questionCount: z.number().int(),
  /** Claims not yet verified. */
  openClaims: z.number().int(),
});
export type AdminCardSummary = z.infer<typeof AdminCardSummarySchema>;

export const ADMIN_PAGE_SIZE = 25;

export const AdminCardListQuerySchema = z
  .object({
    status: ContentStatusSchema.optional(),
    type: CardTypeSchema.optional(),
    origin: ContentOriginSchema.optional(),
    q: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .strict();
export type AdminCardListQuery = z.input<typeof AdminCardListQuerySchema>;

export const AdminCardListSchema = z.object({
  items: z.array(AdminCardSummarySchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  /** Counts per status for the current type/origin/search filter. */
  statusCounts: z.record(ContentStatusSchema, z.number().int()),
});
export type AdminCardList = z.infer<typeof AdminCardListSchema>;
export const AdminCardListResponseSchema = createApiSuccessSchema(AdminCardListSchema);

export const AdminQuizBankQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .strict();

export const AdminQuizBankItemSchema = AdminQuizQuestionSchema.extend({
  card: z.object({
    id: z.string().uuid(),
    title: z.string(),
    type: CardTypeSchema,
    status: ContentStatusSchema,
  }),
  attempts: z.number().int(),
  correctRate: z.number().min(0).max(1).nullable(),
});
export type AdminQuizBankItem = z.infer<typeof AdminQuizBankItemSchema>;
export const AdminQuizBankResponseSchema = createApiSuccessSchema(
  z.object({
    items: z.array(AdminQuizBankItemSchema),
    total: z.number().int(),
    page: z.number().int(),
    pageSize: z.number().int(),
  }),
);

export const AuditEntrySchema = z.object({
  id: z.string().uuid(),
  action: z.string(),
  actor: z.string().nullable(),
  fromStatus: z.string().nullable(),
  toStatus: z.string().nullable(),
  note: z.string().nullable(),
  createdAt: z.string().datetime(),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
export const AuditHistoryResponseSchema = createApiSuccessSchema(
  z.object({ entries: z.array(AuditEntrySchema) }),
);

export const AdminMeSchema = z.object({
  userId: z.string().uuid(),
  role: UserRoleSchema,
  email: z.string().nullable(),
  canEdit: z.boolean(),
});
export type AdminMe = z.infer<typeof AdminMeSchema>;
export const AdminMeResponseSchema = createApiSuccessSchema(AdminMeSchema);

export const AiDraftCreatedResponseSchema = createApiSuccessSchema(
  z.object({
    id: z.string().uuid(),
    status: ContentStatusSchema,
    /** True when a card with the same externalId already existed; nothing new was saved. */
    duplicate: z.boolean(),
  }),
);
