import { AdminCardInputSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { getCard, updateCard } from "@/modules/content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** GET /api/v1/admin/cards/{cardId} — the card with answers, facts, readiness and next steps. */
export const GET = withAuth<Context>(async (_request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  return ok(await getCard(actor, cardId));
});

/** PUT /api/v1/admin/cards/{cardId} — save the whole card (Draft or In review only). */
export const PUT = withAuth<Context>(async (request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  const input = parseSchema(AdminCardInputSchema, await readJson(request));
  return ok(await updateCard(actor, cardId, input));
});
