import type { CardType } from "@sankofa/contracts";

/**
 * Pure helpers for the CMS schedule calendar. Ghana is on GMT all year, so a
 * calendar day in Accra is the UTC day and no time zone library is needed.
 */
const DAY_MS = 86_400_000;

/** YYYY-MM-DD of an instant, in Ghana time. */
export function dayKey(at: Date): string {
  return at.toISOString().slice(0, 10);
}

/** Midnight (Ghana time) at the start of a YYYY-MM-DD day. */
export function startOfDay(day: string): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function addDays(day: string, n: number): string {
  return dayKey(new Date(startOfDay(day).getTime() + n * DAY_MS));
}

export interface DatedEntry {
  type: CardType;
  publishedAt: Date | null;
}

/**
 * Lays entries out over `days` consecutive days from `from`, in publish-time
 * order, and flags days that have no Daily Pulse planned.
 */
export function buildScheduleDays<T extends DatedEntry>(
  entries: readonly T[],
  from: string,
  days: number,
): { date: string; items: T[]; missingDailyPulse: boolean }[] {
  const byDay = new Map<string, T[]>();
  for (let i = 0; i < days; i++) byDay.set(addDays(from, i), []);
  const sorted = [...entries].sort(
    (a, b) => (a.publishedAt?.getTime() ?? 0) - (b.publishedAt?.getTime() ?? 0),
  );
  for (const e of sorted) {
    if (!e.publishedAt) continue;
    byDay.get(dayKey(e.publishedAt))?.push(e);
  }
  return [...byDay.entries()].map(([date, items]) => ({
    date,
    items,
    missingDailyPulse: !items.some((i) => i.type === "DAILY_PULSE"),
  }));
}
