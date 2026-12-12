import { MAX_AVATAR_UPLOAD_BYTES } from "@sankofa/contracts";
import { withAuth, ok } from "../../_lib/http";
import { processAvatar } from "@/infrastructure/images/image-processor";
import { getMediaStorage } from "@/infrastructure/storage";
import { removeMyAvatar, uploadMyAvatar } from "@/modules/users";
import { ValidationError } from "@/shared/errors/app-error";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** POST /api/v1/me/avatar — multipart `file`. Sets the learner's profile photo; returns Me. */
export const POST = withAuth(async (request, actor) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ValidationError("Send the photo as multipart form data.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new ValidationError("Choose a photo to upload.");
  if (file.size > MAX_AVATAR_UPLOAD_BYTES) {
    throw new ValidationError("That photo is over 5 MB. Use a smaller one.");
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return ok(
    await uploadMyAvatar(actor, { bytes }, { storage: getMediaStorage(), process: processAvatar }),
  );
});

/** DELETE /api/v1/me/avatar — removes the profile photo; returns Me. */
export const DELETE = withAuth(async (_request, actor) => {
  return ok(await removeMyAvatar(actor, getMediaStorage()));
});
