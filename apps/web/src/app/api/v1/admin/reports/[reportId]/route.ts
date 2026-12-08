import { ResolveReportRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { resolveReportForAdmin } from "@/modules/reports";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ reportId: string }> };

/** PUT /api/v1/admin/reports/{reportId} — confirm or dismiss a report (editors). */
export const PUT = withAuth<Context>(async (request, actor, { params }) => {
  const reportId = parseParam(UuidParamSchema, (await params).reportId);
  const input = parseSchema(ResolveReportRequestSchema, await readJson(request));
  return ok(await resolveReportForAdmin(actor, reportId, input));
});
