import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";
import { CardTypeSchema, ContentStatusSchema } from "./card.contract";

/**
 * "Report a mistake" on a card. Feeds the editorial quality metric:
 * errors per 1,000 published items (product brief, content pipeline).
 */
export const ReportReasonSchema = z.enum([
  "WRONG_FACT",
  "OUT_OF_DATE",
  "TYPO",
  "BROKEN_LINK",
  "OFFENSIVE",
  "OTHER",
]);
export type ReportReason = z.infer<typeof ReportReasonSchema>;

export const ReportStatusSchema = z.enum(["OPEN", "CONFIRMED", "DISMISSED"]);
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

/** Kinds of report that count as a content error when confirmed. */
export const ERROR_REASONS: readonly ReportReason[] = [
  "WRONG_FACT",
  "OUT_OF_DATE",
  "TYPO",
  "BROKEN_LINK",
];

export const ReportCardRequestSchema = z
  .object({
    reason: ReportReasonSchema,
    message: z.string().trim().max(500).optional(),
  })
  .strict();
export type ReportCardRequest = z.infer<typeof ReportCardRequestSchema>;

export const ReportCardResultSchema = z.object({
  cardId: z.string().uuid(),
  received: z.literal(true),
});
export const ReportCardResponseSchema = createApiSuccessSchema(ReportCardResultSchema);

/* ---------- CMS ---------- */

export const AdminReportSchema = z.object({
  id: z.string().uuid(),
  reason: ReportReasonSchema,
  message: z.string().nullable(),
  status: ReportStatusSchema,
  resolutionNote: z.string().nullable(),
  resolvedBy: z.string().nullable(),
  resolvedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  card: z.object({
    id: z.string().uuid(),
    title: z.string(),
    type: CardTypeSchema,
    status: ContentStatusSchema,
  }),
});
export type AdminReport = z.infer<typeof AdminReportSchema>;

export const AdminReportListQuerySchema = z
  .object({
    status: ReportStatusSchema.default("OPEN"),
    cardId: z.string().uuid().optional(),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  })
  .strict();
export type AdminReportListQuery = z.input<typeof AdminReportListQuerySchema>;

export const AdminReportListSchema = z.object({
  items: z.array(AdminReportSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  statusCounts: z.record(ReportStatusSchema, z.number().int()),
});
export type AdminReportList = z.infer<typeof AdminReportListSchema>;
export const AdminReportListResponseSchema = createApiSuccessSchema(AdminReportListSchema);

export const ResolveReportRequestSchema = z
  .object({
    status: z.enum(["CONFIRMED", "DISMISSED"]),
    note: z.string().trim().max(500).optional(),
  })
  .strict();
export type ResolveReportRequest = z.infer<typeof ResolveReportRequestSchema>;
export const AdminReportResponseSchema = createApiSuccessSchema(AdminReportSchema);

/** Editorial quality over a window (default the last 30 days). */
export const ContentQualitySchema = z.object({
  windowDays: z.number().int(),
  liveCards: z.number().int(),
  openReports: z.number().int(),
  /** Cards with at least one confirmed error report in the window. */
  cardsWithConfirmedErrors: z.number().int(),
  /** cardsWithConfirmedErrors per 1,000 live cards; null when nothing is live. */
  errorsPer1000: z.number().nullable(),
});
export type ContentQuality = z.infer<typeof ContentQualitySchema>;
export const ContentQualityResponseSchema = createApiSuccessSchema(ContentQualitySchema);
