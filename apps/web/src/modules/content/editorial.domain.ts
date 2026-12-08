import {
  CardBodySchemas,
  FINANCE_DISCLAIMER,
  type CardType,
  type ClaimKind,
  type ClaimStatus,
  type ContentOrigin,
  type ContentStatus,
  type EditorialAction,
  type PublishReadiness,
  type UserRole,
  type World,
} from "@sankofa/contracts";
import { ValidationError } from "@/shared/errors/app-error";

/**
 * Pure editorial rules for the Admin CMS (docs/ai/content-pipeline.md):
 * the content state machine, who may do what, and the publish gate
 * (editorial rules + fact-check). No Prisma, no Next.js.
 */

/** Can create, edit, fact-check and move content through the workflow. */
export const EDITORIAL_ROLES: readonly UserRole[] = ["EDITOR", "ADMIN"];
/** Can open the CMS and read content (moderators read only in Phase 1). */
export const CMS_READ_ROLES: readonly UserRole[] = ["EDITOR", "ADMIN", "MODERATOR"];

interface TransitionRule {
  from: readonly ContentStatus[];
  to: ContentStatus;
  /** A reason is required so the writer (or the pipeline) knows what to fix. */
  needsNote?: boolean;
  /** Runs the publish gate before moving. */
  checksReadiness?: boolean;
}

export const TRANSITIONS: Record<EditorialAction, TransitionRule> = {
  SUBMIT_FOR_REVIEW: { from: ["DRAFT"], to: "IN_REVIEW" },
  REQUEST_CHANGES: { from: ["IN_REVIEW"], to: "DRAFT", needsNote: true },
  APPROVE: { from: ["IN_REVIEW"], to: "APPROVED", checksReadiness: true },
  SCHEDULE: { from: ["APPROVED"], to: "SCHEDULED", checksReadiness: true },
  PUBLISH_NOW: { from: ["APPROVED", "SCHEDULED"], to: "PUBLISHED", checksReadiness: true },
  UNSCHEDULE: { from: ["SCHEDULED"], to: "APPROVED" },
  BACK_TO_DRAFT: { from: ["APPROVED", "SCHEDULED", "PUBLISHED"], to: "DRAFT" },
  REJECT: { from: ["DRAFT", "IN_REVIEW"], to: "ARCHIVED", needsNote: true },
  ARCHIVE: { from: ["APPROVED", "SCHEDULED", "PUBLISHED"], to: "ARCHIVED" },
  RESTORE: { from: ["ARCHIVED"], to: "DRAFT" },
};

export function allowedActions(status: ContentStatus): EditorialAction[] {
  return (Object.keys(TRANSITIONS) as EditorialAction[]).filter((action) =>
    TRANSITIONS[action].from.includes(status),
  );
}

/** Content can only be edited before approval, so what was approved is what goes live. */
export function isEditable(status: ContentStatus): boolean {
  return status === "DRAFT" || status === "IN_REVIEW";
}

/** Scheduled cards count as live once their time has passed. */
export function isLive(status: ContentStatus, publishedAt: Date | null, now: Date): boolean {
  if (!publishedAt || publishedAt > now) return false;
  return status === "PUBLISHED" || status === "SCHEDULED";
}

export interface ClaimForCheck {
  kind: ClaimKind;
  status: ClaimStatus;
  sources: readonly string[];
}

export interface CardForCheck {
  type: CardType;
  origin: ContentOrigin;
  title: string;
  body: unknown;
  worlds: readonly World[];
  sourceName: string | null;
  sourceUrl: string | null;
  disclaimer: string | null;
  questionCount: number;
  isFirstWin: boolean;
  claims: readonly ClaimForCheck[];
}

/** Number of distinct websites among the sources (www. ignored). */
export function independentSourceCount(sources: readonly string[]): number {
  const hosts = new Set<string>();
  for (const source of sources) {
    try {
      hosts.add(new URL(source).hostname.toLowerCase().replace(/^www\./, ""));
    } catch {
      // Not a URL: does not count as a source.
    }
  }
  return hosts.size;
}

const KIND_LABEL: Record<ClaimKind, string> = {
  STATISTIC: "number",
  LIVING_PERSON: "claim about a living person",
  OTHER: "claim",
};

/**
 * The publish gate. Lists everything that blocks approval, in plain words for editors.
 * - Body matches its card type.
 * - Quiz cards have a question; the first-win card has exactly one.
 * - Daily Pulse credits and links its source (editorial rule 2).
 * - Investment & Banking cards carry the "not financial advice" disclaimer (rule 5).
 * - Fact-check: every claim verified; numbers need 2 independent sources;
 *   AI drafts must list their claims (an AI Daily Pulse can't skip fact-check).
 */
export function checkReadiness(card: CardForCheck): PublishReadiness {
  const problems: string[] = [];

  if (!card.title.trim()) problems.push("Add a title.");
  if (!CardBodySchemas[card.type].safeParse(card.body).success) {
    problems.push("Finish the card content: some fields are missing or too long.");
  }
  if (card.type === "QUIZ" && card.questionCount === 0) {
    problems.push("Add at least one quiz question.");
  }
  if (card.isFirstWin && card.questionCount !== 1) {
    problems.push("The first-win card needs exactly one quiz question.");
  }
  if (card.type === "DAILY_PULSE" && (!card.sourceName || !card.sourceUrl)) {
    problems.push("Daily Pulse cards must credit and link their source.");
  }
  if (card.worlds.includes("INVESTMENT_BANKING") && !card.disclaimer?.trim()) {
    problems.push(`Investment & Banking cards need the disclaimer "${FINANCE_DISCLAIMER}"`);
  }
  if (card.origin === "AI" && card.type === "DAILY_PULSE" && card.claims.length === 0) {
    problems.push("List the facts in this AI draft so they can be checked.");
  }

  card.claims.forEach((claim, index) => {
    const label = `Fact ${index + 1} (${KIND_LABEL[claim.kind]})`;
    if (claim.status === "DISPUTED") {
      problems.push(`${label} is disputed. Fix or remove it.`);
    } else if (claim.status === "UNCHECKED") {
      problems.push(`${label} is not checked yet.`);
    } else if (claim.kind === "STATISTIC" && independentSourceCount(claim.sources) < 2) {
      problems.push(`${label} needs 2 independent sources.`);
    }
  });

  return { ready: problems.length === 0, problems };
}

export interface TransitionInput {
  note?: string;
  publishAt?: string;
}

export interface TransitionPlan {
  to: ContentStatus;
  publishedAt: Date | null | undefined; // undefined = leave as is
  reviewNote: string | null | undefined;
}

/** Validates one workflow step and works out the new state. Throws ValidationError. */
export function planTransition(
  current: { status: ContentStatus; publishedAt: Date | null },
  action: EditorialAction,
  input: TransitionInput,
  readiness: PublishReadiness,
  now: Date,
): TransitionPlan {
  const rule = TRANSITIONS[action];
  if (!rule.from.includes(current.status)) {
    throw new ValidationError(`You can't do that while the card is ${current.status}.`, {
      action,
      status: current.status,
    });
  }
  const note = input.note?.trim() || undefined;
  if (rule.needsNote && !note) {
    throw new ValidationError("Add a note saying what needs to change.", { field: "note" });
  }
  if (rule.checksReadiness && !readiness.ready) {
    throw new ValidationError("This card is not ready yet.", { problems: readiness.problems });
  }

  switch (action) {
    case "SCHEDULE": {
      const at = input.publishAt ? new Date(input.publishAt) : null;
      if (!at || Number.isNaN(at.getTime()) || at <= now) {
        throw new ValidationError("Pick a go-live time in the future.", { field: "publishAt" });
      }
      return { to: rule.to, publishedAt: at, reviewNote: undefined };
    }
    case "PUBLISH_NOW":
      return { to: rule.to, publishedAt: now, reviewNote: undefined };
    case "UNSCHEDULE":
    case "BACK_TO_DRAFT":
    case "REJECT":
    case "ARCHIVE":
    case "RESTORE":
      return {
        to: rule.to,
        publishedAt: action === "ARCHIVE" ? undefined : null,
        reviewNote: note ?? undefined,
      };
    case "REQUEST_CHANGES":
      return { to: rule.to, publishedAt: undefined, reviewNote: note ?? null };
    case "APPROVE":
    case "SUBMIT_FOR_REVIEW":
      return {
        to: rule.to,
        publishedAt: undefined,
        reviewNote: action === "APPROVE" ? null : undefined,
      };
  }
}
