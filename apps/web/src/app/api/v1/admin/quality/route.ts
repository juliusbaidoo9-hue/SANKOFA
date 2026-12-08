import { withAuth, ok } from "../../_lib/http";
import { getContentQuality } from "@/modules/reports";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/quality — accuracy score: confirmed errors per 1,000 live cards (30 days). */
export const GET = withAuth(async (_request, actor) => ok(await getContentQuality(actor)));
