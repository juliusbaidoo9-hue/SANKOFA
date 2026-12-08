import { AdminUserListQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../../_lib/http";
import { listUsersForAdmin } from "@/modules/users";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/users?q=&role=&page= — admins only. Searches are audit-logged. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    AdminUserListQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await listUsersForAdmin(actor, query));
});
