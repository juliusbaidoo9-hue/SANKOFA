import { withAuth, ok } from "../../_lib/http";
import { getMe } from "@/modules/users";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/auth/session
 * Verifies the Firebase ID token, creates the Sankofa user on first sign-in,
 * and returns the learner's profile. 201 when the user was just created.
 */
export const POST = withAuth(async (_request, actor) => {
  const me = await getMe(actor);
  return ok(me, actor.isNewUser ? 201 : 200);
});
