/**
 * Turns a row of the Notion "Video Queue" (Legend Story videos made by the n8n
 * pipeline) into an AI draft for the CMS inbox. Pure: no imports, so the
 * importer script can load it with plain Node.
 */

export const STORY_TEXT_MAX = 600;
export const STORY_HOOK_MAX = 200;
export const CARD_TITLE_MAX = 120;
export const DISCLAIMER_MAX = 200;
export const LEGEND_STORY_PROMPT_VERSION = "legend-story-v1";

export interface LegendStoryRow {
  pageId: string;
  title: string;
  legend: string;
  script: string;
  cardText: string;
  cardHook: string;
  videoUrl: string;
  imageCredits: string;
  livingPerson: boolean;
}

export interface LegendStoryDraft {
  type: "STORY_TRAILER";
  title: string;
  body: { hook: string; text: string; mediaUrl: string };
  worlds: ["BUSINESS"];
  estimatedSeconds: number;
  sourceName: string | null;
  disclaimer: string | null;
  claims: { text: string; kind: "LIVING_PERSON"; sources: string[] }[];
  ai: { model: string; promptVersion: string };
  externalId: string;
}

const CALL_TO_ACTION = /\s*Learn the full story on Sankofa\.?\s*$/i;

function clip(text: string, max: number): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,;:]+$/, "")}…`;
}

function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+(?:[.!?]+["')\]]*|$)/g) ?? []).map((s) => s.trim()).filter(Boolean);
}

/**
 * Fits a voiceover script into the card's text limit. Drops the spoken
 * call to action, keeps the opening sentences in order, and always keeps the
 * closing lesson. Falls back to a word-boundary cut for a single long sentence.
 */
export function fitStoryText(script: string, max = STORY_TEXT_MAX): string {
  const clean = script.replace(/\s+/g, " ").trim().replace(CALL_TO_ACTION, "").trim();
  if (clean.length <= max) return clean;
  const sentences = splitSentences(clean);
  if (sentences.length < 2) return clip(clean, max);
  const lesson = sentences[sentences.length - 1]!;
  const kept: string[] = [];
  let length = lesson.length;
  for (const sentence of sentences.slice(0, -1)) {
    if (length + 1 + sentence.length > max) break;
    kept.push(sentence);
    length += 1 + sentence.length;
  }
  if (kept.length === 0) return clip(clean, max);
  return [...kept, lesson].join(" ");
}

/** Builds the CMS AI draft for one finished Legend Story video. */
export function buildLegendStoryDraft(row: LegendStoryRow): LegendStoryDraft {
  const title = row.title.trim();
  const legend = row.legend.trim();
  if (!title) throw new Error("The row has no Title.");
  if (!/^https?:\/\//i.test(row.videoUrl.trim())) throw new Error("The row has no Video URL.");
  const script = row.cardText.trim() || row.script.trim();
  if (!script) throw new Error("The row has no Card text or Script.");

  const text = fitStoryText(script);
  const words = text.split(/\s+/).filter(Boolean).length;
  const credits = row.imageCredits.trim();
  return {
    type: "STORY_TRAILER",
    title: clip(legend ? `${title}: ${legend}` : title, CARD_TITLE_MAX),
    body: {
      hook: clip(row.cardHook.trim() || title, STORY_HOOK_MAX),
      text,
      mediaUrl: row.videoUrl.trim(),
    },
    worlds: ["BUSINESS"],
    estimatedSeconds: Math.min(600, Math.max(30, Math.round(words / 2.8) + 15)),
    sourceName: credits ? null : "Sankofa Legend Stories",
    disclaimer: credits ? clip(credits, DISCLAIMER_MAX) : null,
    claims: row.livingPerson
      ? [
          {
            text: `Story about ${legend || title}, a living person: a person must check the facts in the text and video.`,
            kind: "LIVING_PERSON",
            sources: [],
          },
        ]
      : [],
    ai: { model: "n8n-video-pipeline", promptVersion: LEGEND_STORY_PROMPT_VERSION },
    externalId: `notion:${row.pageId.replace(/-/g, "")}`,
  };
}
