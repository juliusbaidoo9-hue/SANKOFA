import { withAuth, ok } from "../../_lib/http";
import { listMyBadges } from "@/modules/gamification";

export const dynamic = "force-dynamic";

/** GET /api/v1/me/badges — every badge, earned or not, with progress. */
export const GET = withAuth(async (_request, actor) => ok(await listMyBadges(actor)));
