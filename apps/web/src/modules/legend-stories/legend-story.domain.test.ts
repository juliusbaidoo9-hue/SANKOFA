import { describe, expect, it } from "vitest";
import { AiDraftInputSchema } from "@sankofa/contracts";
import {
  STORY_TEXT_MAX,
  buildLegendStoryDraft,
  fitStoryText,
  type LegendStoryRow,
} from "./legend-story.domain";

const sentence = (n: number) => `Sentence number ${n} tells part of the story in plain words.`;
const longScript = [
  ...Array.from({ length: 14 }, (_, i) => sentence(i + 1)),
  "Start with what you have.",
  "Learn the full story on Sankofa.",
].join(" ");

const row: LegendStoryRow = {
  pageId: "433c0095-39ed-814a-aad5-f3a132165c61",
  title: "Written Down Twice",
  legend: "Luca Pacioli",
  script: longScript,
  cardText: "",
  cardHook: "",
  videoUrl: "https://example.com/video.mp4",
  imageCredits: "",
  livingPerson: false,
};

describe("fitStoryText", () => {
  it("drops the spoken call to action", () => {
    expect(fitStoryText("A short story. Learn the full story on Sankofa.")).toBe("A short story.");
  });

  it("fits long scripts and keeps the opening and the closing lesson", () => {
    const text = fitStoryText(longScript);
    expect(text.length).toBeLessThanOrEqual(STORY_TEXT_MAX);
    expect(text.startsWith(sentence(1))).toBe(true);
    expect(text.endsWith("Start with what you have.")).toBe(true);
    expect(text).not.toContain("Learn the full story");
  });

  it("cuts a single over-long sentence at a word boundary", () => {
    const text = fitStoryText(`${"word ".repeat(200)}end`);
    expect(text.length).toBeLessThanOrEqual(STORY_TEXT_MAX);
    expect(text.endsWith("…")).toBe(true);
  });
});

describe("buildLegendStoryDraft", () => {
  it("builds a valid AI draft with a stable externalId", () => {
    const draft = buildLegendStoryDraft(row);
    expect(AiDraftInputSchema.safeParse(draft).success).toBe(true);
    expect(draft.title).toBe("Written Down Twice: Luca Pacioli");
    expect(draft.body.hook).toBe("Written Down Twice");
    expect(draft.externalId).toBe("notion:433c009539ed814aaad5f3a132165c61");
    expect(draft.claims).toEqual([]);
  });

  it("prefers the edited Card text and hook over the script", () => {
    const draft = buildLegendStoryDraft({ ...row, cardText: "Edited text.", cardHook: "A hook." });
    expect(draft.body).toMatchObject({ text: "Edited text.", hook: "A hook." });
  });

  it("flags living people for a person to fact-check", () => {
    const draft = buildLegendStoryDraft({ ...row, legend: "Bright Simons", livingPerson: true });
    expect(draft.claims).toHaveLength(1);
    expect(draft.claims[0]?.kind).toBe("LIVING_PERSON");
  });

  it("puts image credits in the disclaimer", () => {
    const draft = buildLegendStoryDraft({ ...row, imageCredits: "Photo: Library of Congress" });
    expect(draft.disclaimer).toBe("Photo: Library of Congress");
    expect(draft.sourceName).toBeNull();
  });

  it("refuses rows without a finished video", () => {
    expect(() => buildLegendStoryDraft({ ...row, videoUrl: "" })).toThrow(/Video URL/);
  });
});
