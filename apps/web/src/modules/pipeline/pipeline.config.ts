import { ConfigurationError } from "@/shared/errors/app-error";
import { ClaudeDrafter } from "./adapters/claude-drafter";
import { DEFAULT_FEEDS, parseFeedList, RssFeedSource } from "./adapters/rss-source";
import { StubDrafter } from "./adapters/stub-drafter";
import { StubSource } from "./adapters/stub-source";
import type { DrafterPort, PipelineDeps, SourcePort } from "./pipeline.ports";

/**
 * Picks the pipeline's parts from the environment:
 * - CONTENT_PIPELINE_SOURCES: comma-separated ids, "rss" and/or "stub".
 *   Default: "rss" in production, "stub" elsewhere.
 * - CONTENT_PIPELINE_RSS_FEEDS: optional "Publisher|url, …" list replacing DEFAULT_FEEDS.
 * - CONTENT_PIPELINE_DRAFTER: "claude" or "stub".
 *   Default: "claude" when ANTHROPIC_API_KEY is set, otherwise "stub".
 * - CONTENT_PIPELINE_MODEL: optional Claude model id (default claude-opus-5-5).
 * The stubs make "[Test]" drafts, so they are refused in production, and
 * "claude" without ANTHROPIC_API_KEY is a configuration error.
 */
export function getPipelineDeps(env: NodeJS.ProcessEnv = process.env): PipelineDeps {
  const production = env.NODE_ENV === "production";
  const apiKey = env.ANTHROPIC_API_KEY?.trim();

  const sourceIds = (env.CONTENT_PIPELINE_SOURCES?.trim() || (production ? "rss" : "stub"))
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const drafterId = env.CONTENT_PIPELINE_DRAFTER?.trim() || (apiKey ? "claude" : "stub");

  const usesStub = sourceIds.includes("stub") || drafterId === "stub";
  if (usesStub && production) {
    throw new ConfigurationError(
      drafterId === "stub" && !apiKey && !env.CONTENT_PIPELINE_DRAFTER?.trim()
        ? "The AI content pipeline needs ANTHROPIC_API_KEY in production."
        : "The stub pipeline parts make test drafts and can't run in production.",
    );
  }

  const sources: SourcePort[] = sourceIds.flatMap((id): SourcePort[] => {
    if (id === "stub") return [new StubSource()];
    if (id === "rss") {
      const custom = parseFeedList(env.CONTENT_PIPELINE_RSS_FEEDS);
      return (custom.length > 0 ? custom : DEFAULT_FEEDS).map((f) => new RssFeedSource(f));
    }
    throw new ConfigurationError(`Unknown pipeline source "${id}".`);
  });

  let drafter: DrafterPort;
  if (drafterId === "stub") drafter = new StubDrafter();
  else if (drafterId === "claude") {
    if (!apiKey) {
      throw new ConfigurationError("The Claude drafter needs ANTHROPIC_API_KEY.");
    }
    drafter = new ClaudeDrafter({ apiKey, model: env.CONTENT_PIPELINE_MODEL });
  } else throw new ConfigurationError(`Unknown pipeline drafter "${drafterId}".`);

  return { sources, drafter };
}
