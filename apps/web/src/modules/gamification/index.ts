/**
 * Gamification module boundary.
 * Owns XP award rules, named levels (Hustler -> Operator -> Builder -> Tycoon -> Legend),
 * daily streaks, weekly streak freezes, and the daily goal bonus.
 */
export {
  getGamificationSummary,
  recordProgress,
  type LearnerContext,
  type PendingAward,
} from "./gamification.service";
export { XP_RULES, levelForXp, quizAward } from "./gamification.domain";
