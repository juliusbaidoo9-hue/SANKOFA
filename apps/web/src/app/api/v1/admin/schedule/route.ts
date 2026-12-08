import { AdminScheduleQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../../_lib/http";
import { getSchedule } from "@/modules/content";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/schedule?from=YYYY-MM-DD&days=7 — what goes live on each day. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    AdminScheduleQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await getSchedule(actor, query));
});
