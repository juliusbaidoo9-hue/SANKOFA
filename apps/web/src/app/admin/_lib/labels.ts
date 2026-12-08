import type {
  CardType,
  ClaimKind,
  ClaimStatus,
  ContentLevel,
  ContentStatus,
  EditorialAction,
  Industry,
  World,
} from "@sankofa/contracts";

export const TYPE_LABEL: Record<CardType, string> = {
  DAILY_PULSE: "Daily Pulse",
  SKILL_BITE: "Skill Bite",
  FRAMEWORK: "Framework",
  QUIZ: "Quiz",
  DILEMMA: "What would you do?",
  STORY_TRAILER: "Story trailer",
};

export const STATUS_LABEL: Record<ContentStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
  SCHEDULED: "Scheduled",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const ACTION_LABEL: Record<EditorialAction, string> = {
  SUBMIT_FOR_REVIEW: "Send for review",
  REQUEST_CHANGES: "Request changes",
  APPROVE: "Approve",
  SCHEDULE: "Schedule",
  PUBLISH_NOW: "Publish now",
  UNSCHEDULE: "Unschedule",
  BACK_TO_DRAFT: "Back to draft",
  REJECT: "Reject",
  ARCHIVE: "Archive",
  RESTORE: "Restore as draft",
};

/** The main next step for each status is shown as the primary button. */
export const PRIMARY_ACTIONS: readonly EditorialAction[] = [
  "SUBMIT_FOR_REVIEW",
  "APPROVE",
  "PUBLISH_NOW",
];

export const WORLD_LABEL: Record<World, string> = {
  BUSINESS: "Business",
  INVESTMENT_BANKING: "Investment & Banking",
  MEDICINE: "Medicine",
  ENGINEERING: "Engineering",
  LAW: "Law",
  AGRICULTURE: "Agriculture",
};

export const INDUSTRY_LABEL: Record<Industry, string> = {
  FOOD_HOSPITALITY: "Food & hospitality",
  RETAIL: "Retail",
  SERVICES: "Services",
  MANUFACTURING: "Manufacturing",
  AGRICULTURE: "Agriculture",
  TECH: "Tech",
  OTHER: "Other",
};

export const LEVEL_LABEL: Record<ContentLevel, string> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

export const CLAIM_KIND_LABEL: Record<ClaimKind, string> = {
  STATISTIC: "Number or statistic",
  LIVING_PERSON: "About a living person",
  OTHER: "Other fact",
};

export const CLAIM_STATUS_LABEL: Record<ClaimStatus, string> = {
  UNCHECKED: "Not checked",
  VERIFIED: "Verified",
  DISPUTED: "Disputed",
};

export function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export const REPORT_REASON_LABEL: Record<import("@sankofa/contracts").ReportReason, string> = {
  WRONG_FACT: "Wrong fact",
  OUT_OF_DATE: "Out of date",
  TYPO: "Typo",
  BROKEN_LINK: "Broken link",
  OFFENSIVE: "Offensive",
  OTHER: "Something else",
};
