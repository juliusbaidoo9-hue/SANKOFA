import { withPublic, ok } from "../../_lib/http";
import { getGuestPreview } from "@/modules/feed";

export const dynamic = "force-dynamic";

/** GET /api/v1/feed/preview — public 3-card preview for guests before sign-up. */
export const GET = withPublic(async () => ok(await getGuestPreview()));
