import type { z } from "zod";
import { ApiErrorSchema } from "@sankofa/contracts";
import { mobileEnv } from "../../config/env";

/** Error with a safe message from the API (or a network problem). */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type TokenProvider = (forceRefresh: boolean) => Promise<string | null>;

export interface ApiClientOptions {
  baseUrl?: string;
  getToken?: TokenProvider;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface RequestOptions<S extends z.ZodTypeAny> {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** JSON-encoded, except FormData, which is sent as multipart as-is. */
  body?: unknown;
  query?: Record<string, string | undefined>;
  /** Envelope schema used to validate the JSON response. */
  schema: S;
  /** Send the Firebase ID token (default true). */
  auth?: boolean;
  /** Overrides the client timeout, e.g. for photo uploads on slow networks. */
  timeoutMs?: number;
}

/**
 * Central HTTP client for /api/v1: attaches the Firebase ID token, applies a
 * timeout suited to slow 3G, retries once with a refreshed token on 401, and
 * validates responses against the shared Zod contracts.
 */
export function createApiClient(options: ApiClientOptions = {}) {
  const baseUrl = (options.baseUrl ?? mobileEnv.apiBaseUrl).replace(/\/+$/, "");
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 15_000;

  async function send(
    path: string,
    init: RequestOptions<z.ZodTypeAny>,
    forceRefresh: boolean,
  ): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const multipart = typeof FormData !== "undefined" && init.body instanceof FormData;
    // Multipart sets its own Content-Type with the boundary.
    if (init.body !== undefined && !multipart) headers["Content-Type"] = "application/json";
    if (init.auth !== false && options.getToken) {
      const token = await options.getToken(forceRefresh);
      if (token) headers.Authorization = `Bearer ${token}`;
    }

    const query = Object.entries(init.query ?? {}).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    );
    const qs = query.length ? `?${new URLSearchParams(query).toString()}` : "";

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), init.timeoutMs ?? timeoutMs);
    try {
      return await fetchImpl(`${baseUrl}${path}${qs}`, {
        method: init.method ?? "GET",
        headers,
        body:
          init.body === undefined
            ? undefined
            : multipart
              ? (init.body as FormData)
              : JSON.stringify(init.body),
        signal: controller.signal,
      });
    } catch {
      throw new ApiError("We couldn't reach Sankofa. Check your connection.", 0, "NETWORK");
    } finally {
      clearTimeout(timer);
    }
  }

  return async function request<S extends z.ZodTypeAny>(
    path: string,
    init: RequestOptions<S>,
  ): Promise<z.infer<S>> {
    let response = await send(path, init, false);
    if (response.status === 401 && init.auth !== false && options.getToken) {
      response = await send(path, init, true);
    }

    const json: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const parsed = ApiErrorSchema.safeParse(json);
      throw new ApiError(
        parsed.success ? parsed.data.error.message : `Request failed (${response.status}).`,
        response.status,
        parsed.success ? parsed.data.error.code : "HTTP_ERROR",
      );
    }

    const parsed = init.schema.safeParse(json);
    if (!parsed.success) {
      throw new ApiError(
        "Sankofa sent something unexpected. Please update the app.",
        0,
        "BAD_RESPONSE",
      );
    }
    return parsed.data;
  };
}
