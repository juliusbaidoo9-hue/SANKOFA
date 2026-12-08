/**
 * Feed module boundary.
 * Owns personalised feed assembly, 10-card cursor pagination, guest 3-card
 * preview, the onboarding first-win card, and the "all caught up" evergreen fallback.
 */
export { getFeedPage, getFirstWinCard, getGuestPreview, mapCardsForViewer } from "./feed.service";
