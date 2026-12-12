import { withPublic, ok, assertInternalSecret } from "../../_lib/http";
import { firebaseIdentityRevoker } from "@/infrastructure/firebase/admin";
import { getMediaStorage } from "@/infrastructure/storage";
import { purgeDeletedAccounts } from "@/modules/users";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/internal/purge-deleted-accounts
 * Called once a day by the scheduler (e.g. a Coolify scheduled task) with
 * `Authorization: Bearer $CRON_SECRET`. Not for clients; not in the public API docs.
 */
export const POST = withPublic(async (request) => {
  assertInternalSecret(request, "CRON_SECRET");
  return ok(await purgeDeletedAccounts(firebaseIdentityRevoker, undefined, undefined, getMediaStorage()));
});
