import { withPublic, ok, assertInternalSecret, readJson } from "../../_lib/http";
import { ingestAiDraft } from "@/modules/content";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/internal/ai-drafts
 * The AI content pipeline posts each draft here with
 * `Authorization: Bearer $CONTENT_PIPELINE_SECRET`. Drafts land in the CMS
 * AI drafts inbox and need fact-check and editor approval before going live.
 */
export const POST = withPublic(async (request) => {
  assertInternalSecret(request, "CONTENT_PIPELINE_SECRET");
  return ok(await ingestAiDraft(await readJson(request)), 201);
});
