import { AdminCardInputSchema, AdminCardListQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema, readJson } from "../../_lib/http";
import { createCard, listCards } from "@/modules/content";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/cards?status=&type=&origin=&q=&page= — CMS content list. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    AdminCardListQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await listCards(actor, query));
});

/** POST /api/v1/admin/cards — create a card as a Draft. */
export const POST = withAuth(async (request, actor) => {
  const input = parseSchema(AdminCardInputSchema, await readJson(request));
  return ok(await createCard(actor, input), 201);
});
