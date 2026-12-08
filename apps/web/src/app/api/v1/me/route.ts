import { withAuth, ok } from "../_lib/http";
import { getMe } from "@/modules/users";

export const dynamic = "force-dynamic";

/** GET /api/v1/me — profile, role, XP, level and streak for the signed-in learner. */
export const GET = withAuth(async (_request, actor) => ok(await getMe(actor)));
