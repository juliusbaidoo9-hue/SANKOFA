import { SubmitQuizAnswerRequestSchema, UuidParamSchema } from "@sankofa/contracts";
import { withAuth, ok, parseParam, parseSchema, readJson } from "../../../_lib/http";
import { submitQuizAnswer } from "@/modules/quizzes";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ questionId: string }> };

/** POST /api/v1/quiz-questions/{questionId}/answers — grade an answer and award XP. */
export const POST = withAuth<Context>(async (request, actor, { params }) => {
  const questionId = parseParam(UuidParamSchema, (await params).questionId);
  const input = parseSchema(SubmitQuizAnswerRequestSchema, await readJson(request));
  return ok(await submitQuizAnswer(actor, questionId, input));
});
