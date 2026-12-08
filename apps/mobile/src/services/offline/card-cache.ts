import { z } from "zod";
import { FeedCardSchema, FeedPageSchema, type FeedCard, type FeedPage } from "@sankofa/contracts";

/**
 * Offline copies of saved cards and the last feed page, so saved cards open
 * without a connection (MVP non-functional requirement). Storage is injected so
 * the logic is testable; the app uses AsyncStorage (see ./storage.ts).
 * Nothing sensitive is stored here: only published lesson content and flags.
 */

export interface KeyValueStore {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
}

const MAX_SAVED = 100;
const savedKey = (userId: string) => `sankofa.saved.v1.${userId}`;
const feedKey = (userId: string) => `sankofa.feed.v1.${userId}`;

async function readJson<T>(
  store: KeyValueStore,
  key: string,
  schema: z.ZodType<T>,
): Promise<T | null> {
  try {
    const raw = await store.getItem(key);
    if (!raw) return null;
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function createCardCache(store: KeyValueStore) {
  return {
    async loadSaved(userId: string): Promise<FeedCard[]> {
      return (await readJson(store, savedKey(userId), z.array(FeedCardSchema))) ?? [];
    },

    async replaceSaved(userId: string, cards: FeedCard[]): Promise<void> {
      await store.setItem(savedKey(userId), JSON.stringify(cards.slice(0, MAX_SAVED)));
    },

    /** Keep the offline list in step when the learner saves or unsaves a card. */
    async setSaved(userId: string, card: FeedCard, saved: boolean): Promise<void> {
      const current = await this.loadSaved(userId);
      const without = current.filter((c) => c.id !== card.id);
      const next = saved
        ? [{ ...card, viewer: card.viewer ? { ...card.viewer, saved: true } : null }, ...without]
        : without;
      await this.replaceSaved(userId, next);
    },

    async loadFeed(userId: string): Promise<FeedPage | null> {
      return readJson(store, feedKey(userId), FeedPageSchema);
    },

    async saveFeed(userId: string, page: FeedPage): Promise<void> {
      await store.setItem(feedKey(userId), JSON.stringify(page));
    },

    async clear(userId: string): Promise<void> {
      await Promise.all([store.removeItem(savedKey(userId)), store.removeItem(feedKey(userId))]);
    },
  };
}

export type CardCache = ReturnType<typeof createCardCache>;
