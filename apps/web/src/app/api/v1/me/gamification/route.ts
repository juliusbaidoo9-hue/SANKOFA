import { withAuth, ok } from "../../_lib/http";
import { getMe } from "@/modules/users";

export const dynamic = "force-dynamic";

/** GET /api/v1/me/gamification — XP, level, streak and today's goal progress. */
export const GET = withAuth(async (_request, actor) => ok((await getMe(actor)).gamification));
