"use client";

/** Small fetch wrapper for /api/v1 used by the CMS pages. Returns the `data` field. */

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }

  /** Plain-language lines for the editor: readiness problems or field errors. */
  get lines(): string[] {
    const d = this.details as
      | { problems?: string[]; formErrors?: string[]; fieldErrors?: Record<string, string[]> }
      | undefined;
    if (d?.problems?.length) return d.problems;
    const fields = Object.entries(d?.fieldErrors ?? {}).flatMap(([field, messages]) =>
      messages.map((m) => `${field}: ${m}`),
    );
    return [...(d?.formErrors ?? []), ...fields];
  }
}

export type TokenGetter = () => Promise<string>;

export async function apiFetch<T>(
  getToken: TokenGetter,
  path: string,
  init?: { method?: string; body?: unknown; form?: FormData },
): Promise<T> {
  const token = await getToken();
  const res = await fetch(`/api/v1${path}`, {
    method: init?.method ?? "GET",
    headers: {
      authorization: `Bearer ${token}`,
      ...(init?.body !== undefined ? { "content-type": "application/json" } : {}),
    },
    body: init?.form ?? (init?.body !== undefined ? JSON.stringify(init.body) : undefined),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as
    { data: T } | { error: { code: string; message: string; details?: unknown } } | null;
  if (!res.ok || !json || "error" in json) {
    const error = json && "error" in json ? json.error : null;
    throw new ApiError(
      error?.message ?? "Something went wrong. Try again.",
      res.status,
      error?.code ?? "UNKNOWN",
      error?.details,
    );
  }
  return json.data;
}
