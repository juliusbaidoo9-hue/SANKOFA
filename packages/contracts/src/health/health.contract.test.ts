import { describe, expect, it } from "vitest";
import { HealthResponseSchema } from "./health.contract";

describe("HealthResponseSchema", () => {
  it("accepts a valid v1 health payload", () => {
    const parsed = HealthResponseSchema.parse({
      data: {
        status: "ok",
        service: "sankofa-api",
        version: "v1",
        timestamp: new Date().toISOString(),
        checks: {
          database: "connected",
        },
      },
    });

    expect(parsed.data.status).toBe("ok");
    expect(parsed.data.version).toBe("v1");
  });

  it("rejects an invalid service name", () => {
    const result = HealthResponseSchema.safeParse({
      data: {
        status: "ok",
        service: "other-service",
        version: "v1",
        timestamp: new Date().toISOString(),
        checks: {
          database: "unconfigured",
        },
      },
    });

    expect(result.success).toBe(false);
  });
});
