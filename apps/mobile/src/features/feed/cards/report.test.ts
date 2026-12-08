import { describe, expect, it } from "vitest";
import { ReportCardRequestSchema } from "@sankofa/contracts";
import { buildReport, REPORT_REASONS } from "./report";

describe("buildReport", () => {
  it("needs a reason", () => {
    expect(buildReport(null, "anything")).toBeNull();
  });

  it("sends a reason alone when there is no message", () => {
    expect(buildReport("TYPO", "  ")).toEqual({ reason: "TYPO" });
  });

  it("needs a message for Something else", () => {
    expect(buildReport("OTHER", "")).toBeNull();
    expect(buildReport("OTHER", " The chart is upside down ")).toEqual({
      reason: "OTHER",
      message: "The chart is upside down",
    });
  });

  it("always produces a request the API accepts", () => {
    for (const { value } of REPORT_REASONS) {
      const req = buildReport(value, "x".repeat(900));
      expect(ReportCardRequestSchema.parse(req)).toEqual(req);
    }
  });
});
