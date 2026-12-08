import { withAuth, ok } from "../../_lib/http";
import { listSavedCards } from "@/modules/progress";

export const dynamic = "force-dynamic";

/** GET /api/v1/me/saved — cards the learner saved, newest first. */
export const GET = withAuth(async (_request, actor) => ok({ cards: await listSavedCards(actor) }));
