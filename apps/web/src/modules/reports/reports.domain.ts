/**
 * Editorial quality metric (product brief): content errors per 1,000 published items.
 * A card counts once however many learners reported the same mistake.
 */
export function errorsPer1000(cardsWithConfirmedErrors: number, liveCards: number): number | null {
  if (liveCards <= 0) return null;
  return Math.round((cardsWithConfirmedErrors / liveCards) * 1000 * 10) / 10;
}

export const QUALITY_WINDOW_DAYS = 30;
