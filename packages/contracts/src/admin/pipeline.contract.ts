import { z } from "zod";
import { createApiSuccessSchema } from "../common/api-response";

/**
 * AI content pipeline run (gather → filter & rank → draft → AI drafts inbox).
 * Called by a scheduler with the CONTENT_PIPELINE_SECRET. Nothing it makes is
 * ever published without an editor.
 */
export const PipelineRunRequestSchema = z
  .object({
    /** Most drafts to create this run. */
    maxDrafts: z.number().int().min(1).max(10).default(3),
    /** Only consider items published in the last N hours. */
    sinceHours: z.number().int().min(1).max(168).default(36),
    /** Gather, filter, rank and draft, but don't save anything. */
    dryRun: z.boolean().default(false),
  })
  .strict();
export type PipelineRunRequest = z.input<typeof PipelineRunRequestSchema>;

export const PipelineSkipReasonSchema = z.enum([
  "UNAPPROVED_SOURCE",
  "TOO_OLD",
  "OFF_TOPIC",
  "DUPLICATE",
  "ALREADY_DRAFTED",
  "BELOW_CUTOFF",
  "DRAFT_FAILED",
]);
export type PipelineSkipReason = z.infer<typeof PipelineSkipReasonSchema>;

export const PipelineRunReportSchema = z.object({
  dryRun: z.boolean(),
  model: z.string(),
  promptVersion: z.string(),
  sources: z.array(
    z.object({ id: z.string(), fetched: z.number().int(), error: z.string().nullable() }),
  ),
  gathered: z.number().int(),
  shortlisted: z.number().int(),
  drafted: z.array(
    z.object({
      cardId: z.string().uuid().nullable(),
      title: z.string(),
      sourceUrl: z.string(),
      score: z.number(),
    }),
  ),
  skipped: z.array(
    z.object({ url: z.string(), reason: PipelineSkipReasonSchema, detail: z.string().nullable() }),
  ),
});
export type PipelineRunReport = z.infer<typeof PipelineRunReportSchema>;
export const PipelineRunResponseSchema = createApiSuccessSchema(PipelineRunReportSchema);
