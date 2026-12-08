import type { RenderedPrompt, SourceItem } from "./pipeline.ports";

/**
 * Versioned prompt templates (content pipeline, stage 3). Never edit a released
 * version: add a new one and point CURRENT at it, so every draft records exactly
 * which prompt produced it.
 */
interface PromptTemplate {
  version: string;
  system: string;
  user: (item: SourceItem, world: string) => string;
}

const DAILY_PULSE_2026_12_08: PromptTemplate = {
  version: "daily-pulse@2026-12-08",
  system: [
    "You write Daily Pulse cards for Sankofa, a free business-learning app for small business owners in Ghana and across Africa.",
    "Rules you must follow:",
    "1. Original wording only. Never copy or closely paraphrase the source article.",
    "2. Teach, don't advise. Never tell the reader to buy, sell or invest in anything, and give no legal or medical advice.",
    "3. Plain English a market trader or shop owner understands. Short sentences. Explain any jargon.",
    "4. Use Ghanaian context: cedis (GH₵), local businesses, local examples.",
    "5. List every fact you state (numbers, dates, names, decisions) in `facts`, one per item. Set aboutLivingPerson=true for any claim about a living person.",
    "6. No gossip, no sensational language, no exclamation marks.",
    "Reply with JSON only, matching this shape:",
    '{"title": string (max 120), "headline": string (max 140), "text": string (max 600, the 3 key points), "whatThisMeansForYou": string (max 300), "quiz": {"prompt": string, "options": string[2-4], "correctIndex": number, "explanation": string}, "facts": [{"text": string, "aboutLivingPerson": boolean}]}',
  ].join("\n"),
  user: (item, world) =>
    [
      `World: ${world === "INVESTMENT_BANKING" ? "Investment & Banking" : "Business"}`,
      `Source: ${item.publisher} (${item.url})`,
      `Published: ${item.publishedAt.toISOString().slice(0, 10)}`,
      `Title: ${item.title}`,
      `Summary: ${item.summary}`,
      "",
      "Write one Daily Pulse card about this for a Ghanaian small business owner.",
    ].join("\n"),
};

export const PROMPT_TEMPLATES = {
  DAILY_PULSE: DAILY_PULSE_2026_12_08,
} as const;

export function renderDailyPulsePrompt(item: SourceItem, world: string): RenderedPrompt {
  const t = PROMPT_TEMPLATES.DAILY_PULSE;
  return { version: t.version, system: t.system, user: t.user(item, world) };
}
