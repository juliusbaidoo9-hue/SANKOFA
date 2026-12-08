import { MAX_IMAGE_UPLOAD_BYTES, MediaListQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../../_lib/http";
import { processImage } from "@/infrastructure/images/image-processor";
import { getMediaStorage } from "@/infrastructure/storage";
import { listMedia, uploadMedia } from "@/modules/media";
import { ValidationError } from "@/shared/errors/app-error";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/v1/admin/media?q=&page= — the photo library. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    MediaListQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await listMedia(actor, query));
});

/**
 * POST /api/v1/admin/media — multipart upload: `file`, `credit`, `alt`, `confirmLicensed=true`.
 * Stored as a resized WebP.
 */
export const POST = withAuth(async (request, actor) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ValidationError("Send the photo as multipart form data.");
  }
  const file = form.get("file");
  if (!(file instanceof File)) throw new ValidationError("Choose a photo to upload.");
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    throw new ValidationError("That photo is over 8 MB. Use a smaller one.");
  }
  const fields = {
    credit: form.get("credit"),
    alt: form.get("alt"),
    confirmLicensed: form.get("confirmLicensed"),
  };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const asset = await uploadMedia(actor, { bytes }, fields, {
    storage: getMediaStorage(),
    process: processImage,
  });
  return ok(asset, 201);
});
