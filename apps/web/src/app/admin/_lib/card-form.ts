import {
  FINANCE_DISCLAIMER,
  type AdminCard,
  type AdminCardInput,
  type CardType,
  type ClaimKind,
  type ContentLevel,
  type DailyPulseBodySchema,
  type DilemmaBodySchema,
  type FrameworkBodySchema,
  type Industry,
  type QuizBodySchema,
  type SkillBiteBodySchema,
  type StoryTrailerBodySchema,
  type World,
} from "@sankofa/contracts";
import type { z } from "zod";

/** Editor state for one card. Kept close to the API input, with text boxes for lists. */

export type DailyPulseBody = z.infer<typeof DailyPulseBodySchema>;
export type SkillBiteBody = z.infer<typeof SkillBiteBodySchema>;
export type FrameworkBody = z.infer<typeof FrameworkBodySchema>;
export type QuizBody = z.infer<typeof QuizBodySchema>;
export type DilemmaBody = z.infer<typeof DilemmaBodySchema>;
export type StoryTrailerBody = z.infer<typeof StoryTrailerBodySchema>;

export type CardBody =
  DailyPulseBody | SkillBiteBody | FrameworkBody | QuizBody | DilemmaBody | StoryTrailerBody;

export interface QuestionForm {
  id?: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ClaimForm {
  id?: string;
  text: string;
  kind: ClaimKind;
  /** One link per line. */
  sourcesText: string;
}

export interface CardImage {
  id: string;
  url: string;
  alt: string;
  credit: string;
}

export interface CardForm {
  type: CardType;
  image: CardImage | null;
  title: string;
  body: CardBody;
  worlds: World[];
  industries: Industry[];
  level: ContentLevel | null;
  frameworkTagsText: string;
  estimatedSeconds: number;
  sourceName: string;
  sourceUrl: string;
  disclaimer: string;
  isEvergreen: boolean;
  isFirstWin: boolean;
  questions: QuestionForm[];
  claims: ClaimForm[];
}

export function emptyBody(type: CardType): CardBody {
  switch (type) {
    case "DAILY_PULSE":
      return { headline: "", text: "", whyItMatters: "" };
    case "SKILL_BITE":
      return {
        slides: [1, 2, 3].map(() => ({ heading: "", text: "" })),
        tryThisToday: "",
      };
    case "FRAMEWORK":
      return { name: "", steps: [1, 2, 3].map(() => ({ label: "", text: "" })), example: "" };
    case "QUIZ":
      return { intro: "" };
    case "DILEMMA":
      return {
        scenario: "",
        choices: [1, 2, 3].map(() => ({ text: "", reveal: "" })),
        frameworkTakeaway: "",
      };
    case "STORY_TRAILER":
      return { hook: "", text: "", mediaUrl: "" };
  }
}

export const emptyQuestion = (): QuestionForm => ({
  prompt: "",
  options: ["", "", ""],
  correctIndex: 0,
  explanation: "",
});

export function newCardForm(type: CardType): CardForm {
  return {
    type,
    image: null,
    title: "",
    body: emptyBody(type),
    worlds: ["BUSINESS"],
    industries: [],
    level: null,
    frameworkTagsText: "",
    estimatedSeconds: type === "SKILL_BITE" ? 90 : 60,
    sourceName: "",
    sourceUrl: "",
    disclaimer: "",
    isEvergreen: false,
    isFirstWin: false,
    questions: type === "QUIZ" ? [emptyQuestion()] : [],
    claims: [],
  };
}

export function formFromCard(card: AdminCard): CardForm {
  const base = emptyBody(card.type);
  return {
    type: card.type,
    image: card.image,
    title: card.title,
    body: { ...base, ...(card.body as object) } as CardBody,
    worlds: card.worlds,
    industries: card.industries,
    level: card.level,
    frameworkTagsText: card.frameworkTags.join(", "),
    estimatedSeconds: card.estimatedSeconds,
    sourceName: card.sourceName ?? "",
    sourceUrl: card.sourceUrl ?? "",
    disclaimer: card.disclaimer ?? "",
    isEvergreen: card.isEvergreen,
    isFirstWin: card.isFirstWin,
    questions: card.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options,
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    })),
    claims: card.claims.map((c) => ({
      id: c.id,
      text: c.text,
      kind: c.kind,
      sourcesText: c.sources.join("\n"),
    })),
  };
}

/** Optional body fields are left out when blank so validation does not trip on "". */
function cleanBody(body: CardBody): CardBody {
  return Object.fromEntries(
    Object.entries(body).filter(([, v]) => !(typeof v === "string" && v.trim() === "")),
  ) as CardBody;
}

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export function toInput(form: CardForm): AdminCardInput {
  return {
    type: form.type,
    title: form.title,
    body: cleanBody(form.body),
    worlds: form.worlds,
    industries: form.industries,
    level: form.level,
    frameworkTags: form.frameworkTagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    estimatedSeconds: form.estimatedSeconds,
    sourceName: form.sourceName.trim() || null,
    sourceUrl: form.sourceUrl.trim() || null,
    disclaimer: form.disclaimer.trim() || null,
    imageId: form.image?.id ?? null,
    isEvergreen: form.isEvergreen,
    isFirstWin: form.isFirstWin,
    questions: form.questions.map((q) => ({
      ...(q.id ? { id: q.id } : {}),
      prompt: q.prompt,
      options: q.options.map((o) => o.trim()).filter(Boolean),
      correctIndex: q.correctIndex,
      explanation: q.explanation,
    })),
    claims: form.claims.map((c) => ({
      ...(c.id ? { id: c.id } : {}),
      text: c.text,
      kind: c.kind,
      sources: lines(c.sourcesText),
    })),
  };
}

/** Investment & Banking cards always carry the disclaimer; fill it in for the editor. */
export function withWorlds(form: CardForm, worlds: World[]): CardForm {
  const needsDisclaimer = worlds.includes("INVESTMENT_BANKING") && !form.disclaimer.trim();
  return { ...form, worlds, disclaimer: needsDisclaimer ? FINANCE_DISCLAIMER : form.disclaimer };
}
