import { EditorialTransitionRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../../_lib/http";
import { transitionCard } from "@/modules/content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** POST /api/v1/admin/cards/{cardId}/transitions — move a card through the editorial workflow. */
export const POST = withAuth<Context>(async (request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  const input = parseSchema(EditorialTransitionRequestSchema, await readJson(request));
  return ok(await transitionCard(actor, cardId, input));
});
