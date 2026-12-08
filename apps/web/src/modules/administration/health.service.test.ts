import { describe, expect, it } from "vitest";
import { HealthStatusSchema } from "@sankofa/contracts";
import { getSystemHealth } from "./health.service";

describe("getSystemHealth", () => {
  it("returns ok when database is connected", async () => {
    const fixedDate = new Date("2026-12-07T12:00:00.000Z");
    const result = await getSystemHealth({
      checkDatabase: async () => "connected",
      now: () => fixedDate,
    });

    expect(HealthStatusSchema.parse(result)).toEqual({
      status: "ok",
      service: "sankofa-api",
      version: "v1",
      timestamp: "2026-12-07T12:00:00.000Z",
      checks: {
        database: "connected",
      },
    });
  });

  it("returns ok with unconfigured database when DATABASE_URL is absent", async () => {
    const result = await getSystemHealth({
      checkDatabase: async () => "unconfigured",
    });

    expect(result.status).toBe("ok");
    expect(result.checks.database).toBe("unconfigured");
  });

  it("returns degraded when database is unreachable", async () => {
    const result = await getSystemHealth({
      checkDatabase: async () => "unreachable",
    });

    expect(result.status).toBe("degraded");
    expect(result.checks.database).toBe("unreachable");
  });
});
