import type { DrafterOutput } from "../pipeline.domain";
import type { DrafterPort, RenderedPrompt, SourceItem } from "../pipeline.ports";

/**
 * Test stand-in for an AI model. Builds a draft from the source item with
 * simple rules instead of calling a model. Titles start with "[Test]" so
 * nobody mistakes these drafts for real ones. Never enabled in production.
 */
export class StubDrafter implements DrafterPort {
  readonly model = "stub-drafter";

  async draft(_prompt: RenderedPrompt, item: SourceItem): Promise<DrafterOutput> {
    const sentences = item.summary
      .split(/(?<=\.)\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const facts = sentences.filter((s) => /\d/.test(s));
    return {
      title: `[Test] ${item.title}`.slice(0, 120),
      headline: item.title.slice(0, 140),
      text: sentences.join(" ").slice(0, 600),
      whatThisMeansForYou:
        "Test draft from the stand-in drafter. An editor rewrites this part in plain words for a small business owner.",
      quiz: {
        prompt: `Who published the news in this card?`,
        options: [item.publisher.slice(0, 120), "A customer", "Your supplier"],
        correctIndex: 0,
        explanation:
          `This came from ${item.publisher}. Always check where a number comes from.`.slice(0, 400),
      },
      facts: (facts.length > 0 ? facts : sentences.slice(0, 1)).map((text) => ({
        text: text.slice(0, 400),
        aboutLivingPerson: false,
      })),
    };
  }
}
