import { AdminQuizBankQuerySchema } from "@sankofa/contracts";
import { withAuth, ok, parseSchema } from "../../_lib/http";
import { listQuizQuestions } from "@/modules/content";

export const dynamic = "force-dynamic";

/** GET /api/v1/admin/quiz-questions?q=&page= — the quiz bank across all cards. */
export const GET = withAuth(async (request, actor) => {
  const query = parseSchema(
    AdminQuizBankQuerySchema,
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  return ok(await listQuizQuestions(actor, query));
});
