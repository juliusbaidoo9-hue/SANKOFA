/**
 * Content module boundary.
 * Owns editorial content items (Daily Pulse, Skill Bites, Frameworks, Dilemmas,
 * Quizzes, Story trailers), lifecycle status, and learner-facing card mapping.
 */
export { toFeedCard, type CardWithQuestions, type ViewerState } from "./card.mapper";
export * from "./content.repository";
export {
  CMS_READ_ROLES,
  EDITORIAL_ROLES,
  allowedActions,
  checkReadiness,
  isEditable,
  planTransition,
} from "./editorial.domain";
export {
  createCard,
  getAdminMe,
  getCard,
  getCardAudit,
  getSchedule,
  ingestAiDraft,
  listCards,
  listQuizQuestions,
  setClaimVerdict,
  transitionCard,
  updateCard,
} from "./editorial.service";
