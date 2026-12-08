import { describe, expect, it } from "vitest";
import { resolveDevIdentity } from "./dev-auth";

describe("developer sign-in", () => {
  const on = { NODE_ENV: "development", DEV_AUTH_ENABLED: "true" };

  it("accepts dev:<email> only when enabled outside production", () => {
    expect(resolveDevIdentity("dev:Ama@Example.com", on)).toEqual({
      firebaseUid: "dev:ama@example.com",
      email: "ama@example.com",
      phoneNumber: null,
      provider: "dev",
    });
  });

  it("ignores normal Firebase tokens", () => {
    expect(resolveDevIdentity("eyJhbGciOi...", on)).toBeNull();
    expect(resolveDevIdentity("eyJhbGciOi...", { NODE_ENV: "development" })).toBeNull();
  });

  it("rejects dev tokens when disabled", () => {
    expect(() => resolveDevIdentity("dev:a@b.co", { NODE_ENV: "development" })).toThrow(
      "Invalid or expired",
    );
  });

  it("refuses to run at all in production", () => {
    expect(() =>
      resolveDevIdentity("anything", { NODE_ENV: "production", DEV_AUTH_ENABLED: "true" }),
    ).toThrow("must never be set in production");
    expect(() => resolveDevIdentity("dev:a@b.co", { NODE_ENV: "production" })).toThrow(
      "Invalid or expired",
    );
  });

  it("rejects malformed emails", () => {
    expect(() => resolveDevIdentity("dev:not-an-email", on)).toThrow("Invalid developer sign-in");
  });
});
