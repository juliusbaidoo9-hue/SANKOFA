import { UpdateProfileRequestSchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema, readJson } from "../../_lib/http";
import { updateMyProfile } from "@/modules/users";

export const dynamic = "force-dynamic";

/** PATCH /api/v1/me/profile — saves onboarding answers and preferences. */
export const PATCH = withAuth(async (request, actor) => {
  const input = parseSchema(UpdateProfileRequestSchema, await readJson(request));
  return ok(await updateMyProfile(actor, input));
});
