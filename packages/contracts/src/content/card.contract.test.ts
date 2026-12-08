import { describe, expect, it } from "vitest";
import {
  CompleteCardRequestSchema,
  FeedCardSchema,
  SkillBiteBodySchema,
  SubmitQuizAnswerRequestSchema,
  UpdateCardInteractionRequestSchema,
} from "./card.contract";

const base = {
  id: "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a10",
  title: "Price for profit",
  worlds: ["BUSINESS"],
  estimatedSeconds: 60,
  source: null,
  disclaimer: null,
  publishedAt: "2026-12-08T00:00:00.000Z",
  questions: [],
  viewer: null,
};

describe("card contracts", () => {
  it("accepts a valid skill bite and rejects too few slides", () => {
    const body = {
      slides: [
        { heading: "a", text: "b" },
        { heading: "c", text: "d" },
        { heading: "e", text: "f" },
      ],
      tryThisToday: "Write down your costs.",
    };
    expect(FeedCardSchema.safeParse({ ...base, type: "SKILL_BITE", body }).success).toBe(true);
    expect(
      SkillBiteBodySchema.safeParse({ ...body, slides: body.slides.slice(0, 2) }).success,
    ).toBe(false);
  });

  it("rejects a body that does not match its card type", () => {
    const parsed = FeedCardSchema.safeParse({
      ...base,
      type: "DAILY_PULSE",
      body: { scenario: "x" },
    });
    expect(parsed.success).toBe(false);
  });

  it("validates action payloads strictly", () => {
    expect(SubmitQuizAnswerRequestSchema.safeParse({ selectedIndex: 2 }).success).toBe(true);
    expect(SubmitQuizAnswerRequestSchema.safeParse({ selectedIndex: 4 }).success).toBe(false);
    expect(SubmitQuizAnswerRequestSchema.safeParse({ selectedIndex: 1, userId: "x" }).success).toBe(
      false,
    );
    expect(CompleteCardRequestSchema.safeParse({}).success).toBe(true);
    expect(CompleteCardRequestSchema.safeParse({ choiceIndex: 3 }).success).toBe(false);
    expect(UpdateCardInteractionRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateCardInteractionRequestSchema.safeParse({ saved: true }).success).toBe(true);
  });
});
