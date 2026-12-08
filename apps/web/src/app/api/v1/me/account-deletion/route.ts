import { RequestAccountDeletionSchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema, readJson } from "../../_lib/http";
import { firebaseIdentityRevoker } from "@/infrastructure/firebase/admin";
import { requestAccountDeletion } from "@/modules/users";

export const dynamic = "force-dynamic";

/** POST /api/v1/me/account-deletion — deactivate now, delete personal data within 30 days. */
export const POST = withAuth(async (request, actor) => {
  parseSchema(RequestAccountDeletionSchema, await readJson(request));
  return ok(await requestAccountDeletion(actor, firebaseIdentityRevoker), 202);
});
