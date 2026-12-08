import { timingSafeEqual } from "node:crypto";
import { withPublic, ok } from "../../_lib/http";
import { firebaseIdentityRevoker } from "@/infrastructure/firebase/admin";
import { purgeDeletedAccounts } from "@/modules/users";
import { ConfigurationError, UnauthorizedError } from "@/shared/errors/app-error";

export const dynamic = "force-dynamic";

function secretMatches(given: string | null, expected: string): boolean {
  if (!given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * POST /api/v1/internal/purge-deleted-accounts
 * Called once a day by the scheduler (e.g. a Coolify scheduled task) with
 * `Authorization: Bearer $CRON_SECRET`. Not for clients; not in the public API docs.
 */
export const POST = withPublic(async (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new ConfigurationError("CRON_SECRET is not set.");
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!secretMatches(token, secret)) throw new UnauthorizedError("Not allowed.");
  return ok(await purgeDeletedAccounts(firebaseIdentityRevoker));
});
