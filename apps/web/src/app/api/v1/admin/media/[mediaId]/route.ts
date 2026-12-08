import { UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam } from "../../../_lib/http";
import { getMediaStorage } from "@/infrastructure/storage";
import { deleteMedia } from "@/modules/media";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ mediaId: string }> };

/** DELETE /api/v1/admin/media/{mediaId} — remove a photo no card uses. */
export const DELETE = withAuth<Context>(async (_request, actor, { params }) => {
  const mediaId = parseParam(UuidParamSchema, (await params).mediaId);
  await deleteMedia(actor, mediaId, getMediaStorage());
  return ok({ deleted: true });
});
