import { describe, expect, it } from "vitest";
import { errorsPer1000 } from "./reports.domain";

describe("errors per 1,000 published items", () => {
  it("scales to 1,000 and rounds to one decimal", () => {
    expect(errorsPer1000(3, 1500)).toBe(2);
    expect(errorsPer1000(1, 12)).toBe(83.3);
    expect(errorsPer1000(0, 400)).toBe(0);
  });
  it("is empty when nothing is live", () => {
    expect(errorsPer1000(0, 0)).toBeNull();
  });
});
