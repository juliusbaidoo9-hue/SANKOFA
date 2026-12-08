import { ChangeRoleRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../../_lib/http";
import { changeUserRole } from "@/modules/users";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ userId: string }> };

/** PUT /api/v1/admin/users/{userId}/role — admins only; not your own role, never the last admin. */
export const PUT = withAuth<Context>(async (request, actor, { params }) => {
  const userId = parseParam(UuidParamSchema, (await params).userId);
  const input = parseSchema(ChangeRoleRequestSchema, await readJson(request));
  return ok(await changeUserRole(actor, userId, input));
});
