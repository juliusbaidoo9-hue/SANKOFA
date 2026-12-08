import { describe, expect, it } from "vitest";
import { decodeFeedCursor, encodeFeedCursor, planAfterFresh } from "./feed.domain";

const id = "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a10";

describe("feed cursor", () => {
  it("round-trips both phases", () => {
    const at = new Date("2026-12-08T06:00:00.000Z");
    for (const phase of ["fresh", "evergreen"] as const) {
      const decoded = decodeFeedCursor(encodeFeedCursor({ phase, after: { publishedAt: at, id } }));
      expect(decoded).toEqual({ phase, after: { publishedAt: at, id } });
    }
    expect(decodeFeedCursor(encodeFeedCursor({ phase: "evergreen", after: null }))).toEqual({
      phase: "evergreen",
      after: null,
    });
  });

  it("rejects tampered or junk cursors", () => {
    expect(decodeFeedCursor("not-a-cursor")).toBeNull();
    const bad = Buffer.from(JSON.stringify({ p: "f", t: "x", i: "y" })).toString("base64url");
    expect(decodeFeedCursor(bad)).toBeNull();
    const sql = Buffer.from(JSON.stringify({ p: "z", t: null, i: null })).toString("base64url");
    expect(decodeFeedCursor(sql)).toBeNull();
  });
});

describe("planAfterFresh", () => {
  const rows = Array.from({ length: 11 }, (_, n) => ({
    id: `${id.slice(0, -2)}${String(n).padStart(2, "0")}`,
    publishedAt: new Date(Date.UTC(2026, 11, 20 - n)),
  }));

  it("serves a full page and points at the last card when more fresh cards exist", () => {
    const plan = planAfterFresh(rows, 10);
    expect(plan.served).toHaveLength(10);
    expect(plan.hasMoreFresh).toBe(true);
    expect(plan.next?.after?.id).toBe(rows[9]!.id);
  });

  it("signals the switch to evergreen when fresh cards run out", () => {
    const plan = planAfterFresh(rows.slice(0, 4), 10);
    expect(plan.served).toHaveLength(4);
    expect(plan.hasMoreFresh).toBe(false);
    expect(plan.next).toBeNull();
  });
});
