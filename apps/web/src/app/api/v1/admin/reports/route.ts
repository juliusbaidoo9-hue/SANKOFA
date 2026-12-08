import { AdminReportListQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../../_lib/http";
import { listReportsForAdmin } from "@/modules/reports";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/reports?status=&cardId=&page= — the learner mistake reports queue. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    AdminReportListQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await listReportsForAdmin(actor, query));
});
