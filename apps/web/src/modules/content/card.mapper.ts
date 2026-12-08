import type { ContentCard, MediaAsset, QuizQuestion } from "@prisma/client";
import { CardBodySchemas, FeedCardSchema, type FeedCard } from "@sankofa/contracts";

export type CardWithQuestions = ContentCard & {
  questions: QuizQuestion[];
  image?: MediaAsset | null;
};

export interface ViewerState {
  liked: boolean;
  saved: boolean;
  completed: boolean;
  /** Question ids the viewer has already answered correctly. */
  correctQuestionIds: ReadonlySet<string>;
}

/**
 * Maps a stored card to the learner-facing DTO.
 * Correct answers are only included for questions this viewer already got right.
 * Returns null (and the feed skips the card) if the stored body is invalid, so one
 * bad CMS entry can never break the feed.
 */
export function toFeedCard(card: CardWithQuestions, viewer: ViewerState | null): FeedCard | null {
  const body = CardBodySchemas[card.type].safeParse(card.body);
  if (!body.success || !card.publishedAt) return null;

  const questions = [...card.questions]
    .sort((a, b) => a.position - b.position)
    .map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      answered: viewer?.correctQuestionIds.has(q.id)
        ? { correctIndex: q.correctIndex, explanation: q.explanation }
        : null,
    }));

  const candidate = {
    id: card.id,
    type: card.type,
    title: card.title,
    body: body.data,
    worlds: card.worlds,
    estimatedSeconds: card.estimatedSeconds,
    source: card.sourceName ? { name: card.sourceName, url: card.sourceUrl } : null,
    disclaimer: card.disclaimer,
    image: card.image
      ? { url: card.image.url, alt: card.image.alt, credit: card.image.credit }
      : null,
    publishedAt: card.publishedAt.toISOString(),
    questions,
    viewer: viewer
      ? { liked: viewer.liked, saved: viewer.saved, completed: viewer.completed }
      : null,
  };

  const parsed = FeedCardSchema.safeParse(candidate);
  return parsed.success ? parsed.data : null;
}
