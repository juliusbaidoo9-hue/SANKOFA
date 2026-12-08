/**
 * Pure feed rules: opaque cursor encoding for two-phase pagination
 * (fresh personalised cards first, then evergreen after "You're all caught up").
 */

export type FeedPhase = "fresh" | "evergreen";

export interface FeedCursor {
  phase: FeedPhase;
  /** Last card served in this phase, or null to start the phase from the top. */
  after: { publishedAt: Date; id: string } | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function encodeFeedCursor(cursor: FeedCursor): string {
  const raw = JSON.stringify({
    p: cursor.phase === "fresh" ? "f" : "e",
    t: cursor.after?.publishedAt.toISOString() ?? null,
    i: cursor.after?.id ?? null,
  });
  return Buffer.from(raw, "utf8").toString("base64url");
}

/** Returns null for anything malformed, so callers can answer 400. */
export function decodeFeedCursor(value: string): FeedCursor | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(value, "base64url").toString("utf8"));
    if (typeof parsed !== "object" || parsed === null) return null;
    const { p, t, i } = parsed as Record<string, unknown>;
    if (p !== "f" && p !== "e") return null;
    const phase: FeedPhase = p === "f" ? "fresh" : "evergreen";
    if (t === null && i === null) return { phase, after: null };
    if (typeof t !== "string" || typeof i !== "string" || !UUID.test(i)) return null;
    const publishedAt = new Date(t);
    if (Number.isNaN(publishedAt.getTime())) return null;
    return { phase, after: { publishedAt, id: i } };
  } catch {
    return null;
  }
}

/**
 * Given what the fresh query returned (asked for pageSize + 1 rows), decide the
 * next cursor and whether to top up the page with evergreen cards.
 */
export function planAfterFresh<T extends { id: string; publishedAt: Date | null }>(
  rows: T[],
  pageSize: number,
): { served: T[]; hasMoreFresh: boolean; next: FeedCursor | null } {
  const hasMoreFresh = rows.length > pageSize;
  const served = rows.slice(0, pageSize);
  const last = served.at(-1);
  if (hasMoreFresh && last?.publishedAt) {
    return {
      served,
      hasMoreFresh,
      next: { phase: "fresh", after: { publishedAt: last.publishedAt, id: last.id } },
    };
  }
  return { served, hasMoreFresh: false, next: null };
}
