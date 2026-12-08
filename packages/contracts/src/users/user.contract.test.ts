import { describe, expect, it } from "vitest";
import { UpdateProfileRequestSchema } from "./user.contract";

describe("UpdateProfileRequestSchema", () => {
  it("accepts partial onboarding updates", () => {
    expect(UpdateProfileRequestSchema.safeParse({ firstName: "Ama" }).success).toBe(true);
    expect(
      UpdateProfileRequestSchema.safeParse({
        worlds: ["BUSINESS", "INVESTMENT_BANKING"],
        dailyGoalMinutes: 10,
        reminderTime: "19:30",
        timeZone: "Africa/Accra",
        completeOnboarding: true,
      }).success,
    ).toBe(true);
  });

  it("rejects worlds that are not open yet, bad goals, times and zones", () => {
    expect(UpdateProfileRequestSchema.safeParse({ worlds: ["MEDICINE"] }).success).toBe(false);
    expect(UpdateProfileRequestSchema.safeParse({ worlds: [] }).success).toBe(false);
    expect(UpdateProfileRequestSchema.safeParse({ dailyGoalMinutes: 20 }).success).toBe(false);
    expect(UpdateProfileRequestSchema.safeParse({ reminderTime: "25:00" }).success).toBe(false);
    expect(UpdateProfileRequestSchema.safeParse({ timeZone: "Mars/Base" }).success).toBe(false);
  });

  it("never accepts a client-supplied role or user id", () => {
    expect(UpdateProfileRequestSchema.safeParse({ role: "ADMIN" }).success).toBe(false);
    expect(UpdateProfileRequestSchema.safeParse({ userId: "x" }).success).toBe(false);
  });
});
