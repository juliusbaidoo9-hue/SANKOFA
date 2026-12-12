import Anthropic from "@anthropic-ai/sdk";
import type { DrafterPort, RenderedPrompt } from "../pipeline.ports";

/** The latest Claude model by default; override with CONTENT_PIPELINE_MODEL. */
export const DEFAULT_CLAUDE_MODEL = "claude-opus-5-5";

/**
 * JSON schema for the Daily Pulse card, sent as Claude's structured output
 * format so the reply is always parseable JSON of this shape. Length limits are
 * stated in the prompt and enforced afterwards by DrafterOutputSchema, which
 * stays the single source of truth for what may be saved.
 */
export const DAILY_PULSE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "headline", "text", "whatThisMeansForYou", "quiz", "facts"],
  properties: {
    title: { type: "string" },
    headline: { type: "string" },
    text: { type: "string" },
    whatThisMeansForYou: { type: "string" },
    quiz: {
      type: "object",
      additionalProperties: false,
      required: ["prompt", "options", "correctIndex", "explanation"],
      properties: {
        prompt: { type: "string" },
        options: { type: "array", items: { type: "string" } },
        correctIndex: { type: "integer" },
        explanation: { type: "string" },
      },
    },
    facts: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "aboutLivingPerson"],
        properties: {
          text: { type: "string" },
          aboutLivingPerson: { type: "boolean" },
        },
      },
    },
  },
} as const;

/** The subset of the Anthropic client this adapter uses, so tests can fake it. */
export interface ClaudeMessagesClient {
  beta: { messages: Pick<Anthropic["beta"]["messages"], "create"> };
}

export interface ClaudeDrafterOptions {
  apiKey: string;
  model?: string;
  /** Injected in tests. */
  client?: ClaudeMessagesClient;
}

/**
 * Drafts Daily Pulse cards with Claude (Anthropic API). One request per story,
 * structured JSON output, adaptive thinking at medium effort. If Claude's
 * safety checks decline a request, the API retries it on a fallback model
 * (`fallbacks: "default"`); if the whole chain declines, the draft fails and
 * the run reports it. The output is still validated before anything is saved.
 */
export class ClaudeDrafter implements DrafterPort {
  readonly model: string;
  private readonly client: ClaudeMessagesClient;

  constructor(opts: ClaudeDrafterOptions) {
    this.model = opts.model?.trim() || DEFAULT_CLAUDE_MODEL;
    this.client = opts.client ?? new Anthropic({ apiKey: opts.apiKey, maxRetries: 2 });
  }

  async draft(prompt: RenderedPrompt): Promise<unknown> {
    const response = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: DAILY_PULSE_JSON_SCHEMA },
      },
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
    });

    if (response.stop_reason === "refusal") {
      throw new Error(
        `Claude declined to draft this story${response.stop_details?.category ? ` (${response.stop_details.category})` : ""}.`,
      );
    }
    if (response.stop_reason === "max_tokens") {
      throw new Error("Claude's reply was cut off before the card was finished.");
    }
    const text = response.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("");
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("Claude's reply wasn't valid JSON.");
    }
  }
}
