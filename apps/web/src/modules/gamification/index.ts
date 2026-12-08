/**
 * Gamification module boundary.
 * Owns XP award rules, named levels (Hustler -> Operator -> Builder -> Tycoon -> Legend),
 * daily streaks, weekly streak freezes, the daily goal bonus, and badges.
 */
export {
  getGamificationSummary,
  recordProgress,
  type LearnerContext,
  type PendingAward,
} from "./gamification.service";
export { XP_RULES, levelForXp, quizAward } from "./gamification.domain";
export { listMyBadges } from "./badges.service";
export { BADGE_RULES, evaluateBadges } from "./badges.domain";
