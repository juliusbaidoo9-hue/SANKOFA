import { withAuth, ok } from "../../_lib/http";
import { getAdminMe } from "@/modules/content";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/me — who is signed in to the CMS and whether they can edit. 403 for learners. */
export const GET = withAuth(async (_request, actor) => ok(await getAdminMe(actor)));
