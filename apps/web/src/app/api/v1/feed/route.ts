import { FeedQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../_lib/http";
import { getFeedPage } from "@/modules/feed";

export const dynamic = "force-dynamic";

/** GET /api/v1/feed?cursor= — personalised feed, 10 cards per page. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    FeedQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await getFeedPage(actor, query.cursor));
});
