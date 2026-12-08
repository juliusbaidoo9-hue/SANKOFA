import { CompleteCardRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { completeCard } from "@/modules/progress";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** POST /api/v1/cards/{cardId}/complete — finish a card and collect its XP once. */
export const POST = withAuth<Context>(async (request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  const input = parseSchema(CompleteCardRequestSchema, await readJson(request));
  return ok(await completeCard(actor, cardId, input));
});
