import { UpdateCardInteractionRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { updateCardInteraction } from "@/modules/progress";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** PUT /api/v1/cards/{cardId}/interaction — like/unlike and save/unsave a card. */
export const PUT = withAuth<Context>(async (request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  const input = parseSchema(UpdateCardInteractionRequestSchema, await readJson(request));
  return ok(await updateCardInteraction(actor, cardId, input));
});
