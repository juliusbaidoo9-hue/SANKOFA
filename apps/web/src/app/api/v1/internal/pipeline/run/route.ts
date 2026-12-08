import { PipelineRunRequestSchema } from "@sankofa/contracts";
import { withPublic, ok, assertInternalSecret, parseSchema, readJson } from "../../../_lib/http";
import { getPipelineDeps, runPipeline } from "@/modules/pipeline";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/internal/pipeline/run
 * Called by a scheduler (daily) with `Authorization: Bearer $CONTENT_PIPELINE_SECRET`.
 * Gathers, filters, ranks and drafts Daily Pulse cards into the AI drafts inbox.
 */
export const POST = withPublic(async (request) => {
  assertInternalSecret(request, "CONTENT_PIPELINE_SECRET");
  const input = parseSchema(PipelineRunRequestSchema, await readJson(request));
  return ok(await runPipeline(getPipelineDeps(), input));
});
