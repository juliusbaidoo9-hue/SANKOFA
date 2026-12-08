import { describe, expect, it } from "vitest";
import type { FeedCard } from "@sankofa/contracts";
import { createCardCache, type KeyValueStore } from "./card-cache";

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
  };
}

const card = (id: string): FeedCard => ({
  id,
  type: "DAILY_PULSE",
  title: "Pulse",
  body: { headline: "h", text: "t", whyItMatters: "w" },
  worlds: ["BUSINESS"],
  estimatedSeconds: 30,
  source: null,
  disclaimer: null,
  publishedAt: "2026-12-08T00:00:00.000Z",
  questions: [],
  viewer: { liked: false, saved: false, completed: false },
});

const A = "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a10";
const B = "7f1c0f43-3f39-4a4b-9a43-2a0b1f8b5a11";

describe("card cache", () => {
  it("adds, de-duplicates and removes saved cards per user", async () => {
    const cache = createCardCache(memoryStore());
    await cache.setSaved("u1", card(A), true);
    await cache.setSaved("u1", card(B), true);
    await cache.setSaved("u1", card(A), true);
    expect((await cache.loadSaved("u1")).map((c) => c.id)).toEqual([A, B]);
    expect((await cache.loadSaved("u1"))[0]?.viewer?.saved).toBe(true);
    await cache.setSaved("u1", card(A), false);
    expect((await cache.loadSaved("u1")).map((c) => c.id)).toEqual([B]);
    expect(await cache.loadSaved("u2")).toEqual([]);
  });

  it("ignores corrupt or out-of-date cached data instead of crashing", async () => {
    const store = memoryStore();
    const cache = createCardCache(store);
    store.data.set("sankofa.saved.v1.u1", "{not json");
    expect(await cache.loadSaved("u1")).toEqual([]);
    store.data.set("sankofa.feed.v1.u1", JSON.stringify({ cards: [{ id: "x" }] }));
    expect(await cache.loadFeed("u1")).toBeNull();
  });

  it("round-trips a feed page and clears on sign-out", async () => {
    const cache = createCardCache(memoryStore());
    const page = { cards: [card(A)], nextCursor: null, caughtUp: false, evergreenStartIndex: null };
    await cache.saveFeed("u1", page);
    expect(await cache.loadFeed("u1")).toEqual(page);
    await cache.clear("u1");
    expect(await cache.loadFeed("u1")).toBeNull();
  });
});
