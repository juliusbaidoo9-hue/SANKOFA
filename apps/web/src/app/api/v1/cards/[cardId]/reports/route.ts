import { ReportCardRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { reportCard } from "@/modules/reports";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** POST /api/v1/cards/{cardId}/reports — a learner flags a mistake on a live card. */
export const POST = withAuth<Context>(async (request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  const input = parseSchema(ReportCardRequestSchema, await readJson(request));
  return ok(await reportCard(actor, cardId, input), 201);
});
