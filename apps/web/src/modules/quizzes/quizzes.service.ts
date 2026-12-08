import type { QuizAnswerResult, SubmitQuizAnswerRequest } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { publishedWhere } from "@/modules/content";
import { quizAward, recordProgress, type PendingAward } from "@/modules/gamification";
import { getLearnerContext } from "@/modules/users";
import { assertAuthenticated, type AuthActor } from "@/shared/authorization/rbac";
import { ConflictError, NotFoundError, ValidationError } from "@/shared/errors/app-error";

/** Time credited towards the daily goal for answering a question for the first time. */
export const SECONDS_PER_QUESTION = 15;

/**
 * Scores a learner's answer. +10 XP when right on the first try, +5 when right later.
 * Once a question is answered correctly, further submissions are graded but pay nothing.
 * The correct answer and explanation are only revealed after a correct answer.
 */
export async function submitQuizAnswer(
  actor: AuthActor | null,
  questionId: string,
  input: SubmitQuizAnswerRequest,
  db: typeof prisma = prisma,
  now: Date = new Date(),
): Promise<QuizAnswerResult> {
  const { userId } = assertAuthenticated(actor);
  const question = await db.quizQuestion.findFirst({
    where: { id: questionId, card: publishedWhere(now) },
  });
  if (!question) throw new NotFoundError("Question not found.");
  if (input.selectedIndex >= question.options.length) {
    throw new ValidationError("That option does not exist.", { field: "selectedIndex" });
  }

  const { learner } = await getLearnerContext(db, userId);
  const isCorrect = input.selectedIndex === question.correctIndex;

  return db.$transaction(async (tx) => {
    const previous = await tx.quizAttempt.findMany({
      where: { userId, questionId },
      select: { isCorrect: true },
    });
    const alreadyCorrect = previous.some((a) => a.isCorrect);
    const attemptNumber = previous.length + 1;
    const awards: PendingAward[] = [];

    if (!alreadyCorrect) {
      const inserted = await tx.quizAttempt.createMany({
        data: [
          { userId, questionId, selectedIndex: input.selectedIndex, isCorrect, attemptNumber },
        ],
        skipDuplicates: true,
      });
      if (inserted.count === 0) {
        throw new ConflictError("That answer is already being processed. Please try again.");
      }
      const award = quizAward(isCorrect, attemptNumber);
      if (award) awards.push({ ...award, sourceKey: `quiz:${question.id}` });
    }

    const seconds = !alreadyCorrect && attemptNumber === 1 ? SECONDS_PER_QUESTION : 0;
    const reward = await recordProgress(tx, learner, { awards, secondsLearned: seconds }, now);
    const reveal = isCorrect || alreadyCorrect;

    return {
      questionId: question.id,
      isCorrect,
      attemptNumber: alreadyCorrect ? previous.length : attemptNumber,
      correctIndex: reveal ? question.correctIndex : null,
      explanation: reveal ? question.explanation : null,
      reward,
    };
  });
}
