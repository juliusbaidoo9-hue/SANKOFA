import { describe, expect, it } from "vitest";
import { CardBodySchemas } from "@sankofa/contracts";
import { seedCards } from "./seed-content";

describe("seed content", () => {
  it.each(seedCards.map((c) => [c.key, c] as const))("%s matches its card schema", (_key, card) => {
    expect(CardBodySchemas[card.type].safeParse(card.body).success).toBe(true);
    for (const q of card.questions ?? []) {
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.correctIndex).toBeLessThan(q.options.length);
    }
  });

  it("has exactly one first-win card with a question, and quiz cards have questions", () => {
    const firstWin = seedCards.filter((c) => c.isFirstWin);
    expect(firstWin).toHaveLength(1);
    expect(firstWin[0]?.questions?.length).toBe(1);
    for (const c of seedCards.filter((c) => c.type === "QUIZ")) {
      expect(c.questions?.length).toBeGreaterThan(0);
    }
  });

  it("has unique type + title pairs (the seed's idempotency key)", () => {
    const keys = seedCards.map((c) => `${c.type}:${c.title}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("puts a disclaimer on every Investment & Banking card", () => {
    for (const c of seedCards.filter((c) => c.worlds.includes("INVESTMENT_BANKING"))) {
      expect(c.disclaimer).toBeTruthy();
    }
  });
});
