import { UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam } from "../../../../_lib/http";
import { getCardAudit } from "@/modules/content";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ cardId: string }> };

/** GET /api/v1/admin/cards/{cardId}/audit — who changed what, newest first. */
export const GET = withAuth<Context>(async (_request, actor, { params }) => {
  const cardId = parseParam(UuidParamSchema, (await params).cardId);
  return ok({ entries: await getCardAudit(actor, cardId) });
});
