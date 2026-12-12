import { describe, expect, it } from "vitest";
import { z } from "zod";
import { createApiSuccessSchema } from "@sankofa/contracts";
import { ApiError, createApiClient } from "./client";

const schema = createApiSuccessSchema(z.object({ ok: z.boolean() }));
const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("api client", () => {
  it("sends the bearer token and validates the envelope", async () => {
    const seen: (string | null)[] = [];
    const request = createApiClient({
      baseUrl: "http://api/v1/",
      getToken: async () => "tok",
      fetchImpl: async (url, init) => {
        seen.push(String(url), new Headers(init?.headers).get("Authorization"));
        return jsonResponse(200, { data: { ok: true } });
      },
    });
    await expect(request("/me", { schema, query: { cursor: undefined } })).resolves.toEqual({
      data: { ok: true },
    });
    expect(seen).toEqual(["http://api/v1/me", "Bearer tok"]);
  });

  it("retries once with a refreshed token after a 401", async () => {
    const refreshFlags: boolean[] = [];
    let calls = 0;
    const request = createApiClient({
      baseUrl: "http://api/v1",
      getToken: async (force) => {
        refreshFlags.push(force);
        return force ? "fresh" : "stale";
      },
      fetchImpl: async () => {
        calls += 1;
        return calls === 1
          ? jsonResponse(401, { error: { code: "UNAUTHORIZED", message: "expired" } })
          : jsonResponse(200, { data: { ok: true } });
      },
    });
    await request("/me", { schema });
    expect(refreshFlags).toEqual([false, true]);
  });

  it("surfaces the API's safe error message and maps network failures", async () => {
    const failing = createApiClient({
      baseUrl: "http://api/v1",
      fetchImpl: async () =>
        jsonResponse(400, {
          error: { code: "VALIDATION_ERROR", message: "Pick one of the choices first." },
        }),
    });
    await expect(failing("/x", { schema, auth: false })).rejects.toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Pick one of the choices first.",
    });

    const offline = createApiClient({
      baseUrl: "http://api/v1",
      fetchImpl: async () => {
        throw new TypeError("Network request failed");
      },
    });
    await expect(offline("/x", { schema, auth: false })).rejects.toBeInstanceOf(ApiError);
  });

  it("rejects responses that do not match the contract", async () => {
    const request = createApiClient({
      baseUrl: "http://api/v1",
      fetchImpl: async () => jsonResponse(200, { data: { ok: "yes" } }),
    });
    await expect(request("/x", { schema, auth: false })).rejects.toMatchObject({
      code: "BAD_RESPONSE",
    });
  });

  it("sends FormData as multipart without forcing a JSON content type", async () => {
    let seen: { method?: string; type: string | null; body: unknown } | null = null;
    const request = createApiClient({
      baseUrl: "http://api/v1",
      fetchImpl: async (_url, init) => {
        seen = {
          method: init?.method,
          type: new Headers(init?.headers).get("Content-Type"),
          body: init?.body,
        };
        return jsonResponse(200, { data: { ok: true } });
      },
    });
    const form = new FormData();
    form.append("file", "x");
    await request("/me/avatar", { method: "POST", body: form, schema });
    expect(seen).toEqual({ method: "POST", type: null, body: form });
  });
});
