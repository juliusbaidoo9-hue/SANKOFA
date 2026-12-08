import { withAuth, ok } from "../../_lib/http";
import { getFirstWinCard } from "@/modules/feed";

export const dynamic = "force-dynamic";

/** GET /api/v1/onboarding/first-win — the story + quiz card for onboarding step 9. */
export const GET = withAuth(async (_request, actor) => ok(await getFirstWinCard(actor)));
