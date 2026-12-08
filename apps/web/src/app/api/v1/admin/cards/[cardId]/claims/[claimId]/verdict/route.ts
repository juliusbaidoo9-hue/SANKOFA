import { ClaimVerdictRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../../../../_lib/http";
import { setClaimVerdict } from "@/modules/content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string; claimId: string }> };

/** PUT /api/v1/admin/cards/{cardId}/claims/{claimId}/verdict — record a fact-check verdict. */
export const PUT = withAuth<Context>(async (request, actor, { params }) => {
  const p = await params;
  const cardId = parseParam(UuidParamSchema, p.cardId);
  const claimId = parseParam(UuidParamSchema, p.claimId);
  const input = parseSchema(ClaimVerdictRequestSchema, await readJson(request));
  return ok(await setClaimVerdict(actor, cardId, claimId, input));
});
