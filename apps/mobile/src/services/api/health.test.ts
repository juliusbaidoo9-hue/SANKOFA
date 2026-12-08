import { describe, expect, it } from "vitest";
import { fetchApiHealth } from "./health";

describe("fetchApiHealth", () => {
  it("parses and returns a valid /api/v1/health response", async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          data: {
            status: "ok",
            service: "sankofa-api",
            version: "v1",
            timestamp: "2026-12-07T12:00:00.000Z",
            checks: {
              database: "connected",
            },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );

    const health = await fetchApiHealth("http://localhost:3000/api/v1", mockFetch);
    expect(health.status).toBe("ok");
    expect(health.checks.database).toBe("connected");
  });

  it("throws on non-2xx responses", async () => {
    const mockFetch: typeof fetch = async () => new Response(null, { status: 503 });

    await expect(fetchApiHealth("http://localhost:3000/api/v1", mockFetch)).rejects.toThrow(
      "Health check failed with status 503.",
    );
  });
});
