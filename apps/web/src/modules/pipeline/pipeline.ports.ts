/**
 * Swappable parts of the AI content pipeline. Real adapters (a licensed news
 * API, Bank of Ghana releases, an LLM provider) implement these later; for now
 * the stub adapters in ./adapters stand in so the whole flow can be tested.
 */

/** One candidate story or release found by a source. */
export interface SourceItem {
  /** The page to credit and link. */
  url: string;
  title: string;
  /** A short summary or the opening paragraph, in the source's own words. */
  summary: string;
  publishedAt: Date;
  /** Who published it, as it should be credited on the card. */
  publisher: string;
}

export interface SourcePort {
  /** Stable id, used in run reports, e.g. "bog-press". */
  readonly id: string;
  fetchItems(since: Date): Promise<SourceItem[]>;
}

/** A fully rendered prompt for one item. */
export interface RenderedPrompt {
  version: string;
  system: string;
  user: string;
}

export interface DrafterPort {
  /** Recorded on every draft, e.g. "claude-sonnet-5-5" or "stub-drafter". */
  readonly model: string;
  /** Returns the model's JSON output. It is validated before anything is saved. */
  draft(prompt: RenderedPrompt, item: SourceItem): Promise<unknown>;
}

export interface PipelineDeps {
  sources: SourcePort[];
  drafter: DrafterPort;
}
