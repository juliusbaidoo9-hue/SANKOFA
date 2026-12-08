import { describe, expect, it } from "vitest";
import {
  AdminCardInputSchema,
  AdminQuizQuestionInputSchema,
  AiDraftInputSchema,
  EditorialTransitionRequestSchema,
} from "./admin-content.contract";

const skillBite = {
  type: "SKILL_BITE",
  title: "Price for profit",
  body: {
    slides: [
      { heading: "a", text: "b" },
      { heading: "c", text: "d" },
      { heading: "e", text: "f" },
    ],
    tryThisToday: "List your costs.",
  },
  worlds: ["BUSINESS"],
};

describe("admin content contracts", () => {
  it("fills safe defaults and validates the body against its type", () => {
    const parsed = AdminCardInputSchema.parse(skillBite);
    expect(parsed).toMatchObject({
      industries: [],
      questions: [],
      claims: [],
      estimatedSeconds: 60,
    });
    const wrong = AdminCardInputSchema.safeParse({ ...skillBite, type: "DAILY_PULSE" });
    expect(wrong.success).toBe(false);
    if (!wrong.success) expect(wrong.error.issues[0]?.path[0]).toBe("body");
  });

  it("turns blank optional text into null and rejects unknown fields", () => {
    expect(AdminCardInputSchema.parse({ ...skillBite, sourceName: "  " }).sourceName).toBeNull();
    expect(AdminCardInputSchema.safeParse({ ...skillBite, status: "PUBLISHED" }).success).toBe(
      false,
    );
  });

  it("keeps the correct answer inside the options", () => {
    const q = { prompt: "p", options: ["a", "b"], correctIndex: 2, explanation: "e" };
    expect(AdminQuizQuestionInputSchema.safeParse(q).success).toBe(false);
    expect(AdminQuizQuestionInputSchema.safeParse({ ...q, correctIndex: 1 }).success).toBe(true);
  });

  it("requires AI drafts to say which model and prompt made them", () => {
    expect(AiDraftInputSchema.safeParse(skillBite).success).toBe(false);
    expect(
      AiDraftInputSchema.safeParse({ ...skillBite, ai: { model: "m", promptVersion: "v1" } })
        .success,
    ).toBe(true);
    expect(
      AiDraftInputSchema.safeParse({
        ...skillBite,
        isFirstWin: true,
        ai: { model: "m", promptVersion: "v1" },
      }).success,
    ).toBe(false);
  });

  it("accepts only known workflow actions", () => {
    expect(EditorialTransitionRequestSchema.safeParse({ action: "APPROVE" }).success).toBe(true);
    expect(EditorialTransitionRequestSchema.safeParse({ action: "AUTO_PUBLISH" }).success).toBe(
      false,
    );
  });
});
