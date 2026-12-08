import {
  FINANCE_DISCLAIMER,
  type AiDraftInput,
  type ClaimKind,
  type PipelineSkipReason,
  type World,
} from "@sankofa/contracts";
import { z } from "zod";
import { approvedSourceFor } from "./approved-sources";
import type { SourceItem } from "./pipeline.ports";

/* ---------- Stage 2: filter ---------- */

/** Gossip, sensationalism and clickbait (content pipeline, stage 2). */
const BLOCKED_PATTERNS = [
  /\bshock(ing)?\b/i,
  /\byou won'?t believe\b/i,
  /\bscandal\b/i,
  /\bslay queen\b/i,
  /\bcelebrity\b/i,
  /\bdating\b/i,
  /\bbreak-?up\b/i,
  /\bwedding\b/i,
  /\bbody ?shaming\b/i,
  /\bviral video\b/i,
  /\bnude\b/i,
  /\bjuju\b/i,
  /!{2,}/,
];

export function isOffTopic(item: Pick<SourceItem, "title" | "summary">): boolean {
  const text = `${item.title} ${item.summary}`;
  return BLOCKED_PATTERNS.some((p) => p.test(text));
}

/** Lower-case words of 3+ letters, without common filler words. */
export function titleWords(title: string): Set<string> {
  const stop = new Set(["the", "and", "for", "with", "from", "this", "that", "its", "are", "has"]);
  return new Set(
    title
      .toLowerCase()
      .replace(/[^a-z0-9%\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stop.has(w)),
  );
}

/** Jaccard similarity of two titles' words, 0 to 1. */
export function titleSimilarity(a: string, b: string): number {
  const wa = titleWords(a);
  const wb = titleWords(b);
  if (wa.size === 0 || wb.size === 0) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / (wa.size + wb.size - shared);
}

export const DUPLICATE_SIMILARITY = 0.6;

export function normaliseUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const k of [...u.searchParams.keys()]) {
      if (k.startsWith("utm_") || k === "fbclid") u.searchParams.delete(k);
    }
    return `${u.protocol}//${u.hostname.toLowerCase()}${u.pathname.replace(/\/$/, "")}${u.search}`;
  } catch {
    return url;
  }
}

export interface Skip {
  url: string;
  reason: PipelineSkipReason;
  detail: string | null;
}

/**
 * Drops unapproved, old, off-topic and duplicate items. When two items tell the
 * same story, an official source wins, then the newer one. A story is dropped
 * as already drafted when any of its copies already has a card, so another
 * site's version of yesterday's story isn't drafted again.
 */
export function filterItems(
  items: readonly SourceItem[],
  opts: { since: Date; alreadyDrafted: ReadonlySet<string> },
): { kept: SourceItem[]; skipped: Skip[] } {
  const skipped: Skip[] = [];
  const candidates: SourceItem[] = [];
  for (const item of items) {
    const skip = (reason: PipelineSkipReason, detail: string | null = null) =>
      skipped.push({ url: item.url, reason, detail });
    if (!approvedSourceFor(item.url)) skip("UNAPPROVED_SOURCE", item.url);
    else if (item.publishedAt < opts.since) skip("TOO_OLD");
    else if (isOffTopic(item)) skip("OFF_TOPIC");
    else candidates.push(item);
  }

  const preferred = [...candidates].sort((a, b) => {
    const oa = approvedSourceFor(a.url)?.official ? 1 : 0;
    const ob = approvedSourceFor(b.url)?.official ? 1 : 0;
    return ob - oa || b.publishedAt.getTime() - a.publishedAt.getTime();
  });
  // Group copies of the same story; the first of each group represents it.
  const groups: SourceItem[][] = [];
  for (const item of preferred) {
    const url = normaliseUrl(item.url);
    const group = groups.find((g) =>
      g.some(
        (k) =>
          normaliseUrl(k.url) === url ||
          titleSimilarity(k.title, item.title) >= DUPLICATE_SIMILARITY,
      ),
    );
    if (group) group.push(item);
    else groups.push([item]);
  }

  const kept: SourceItem[] = [];
  for (const [lead, ...copies] of groups) {
    for (const copy of copies) {
      skipped.push({ url: copy.url, reason: "DUPLICATE", detail: lead!.url });
    }
    const drafted = [lead!, ...copies].find((i) => opts.alreadyDrafted.has(normaliseUrl(i.url)));
    if (drafted) skipped.push({ url: lead!.url, reason: "ALREADY_DRAFTED", detail: drafted.url });
    else kept.push(lead!);
  }
  return { kept, skipped };
}

/* ---------- Stage 2: rank ---------- */

/** Topics that matter to Ghanaian SME owners, with weights. */
const RELEVANCE_TERMS: readonly [RegExp, number][] = [
  [/\b(sme|small business(es)?|traders?|entrepreneurs?|msme)\b/i, 3],
  [/\b(policy rate|interest rates?|lending rates?|loans?|credit)\b/i, 3],
  [/\b(inflation|prices?|cost of living|fuel)\b/i, 3],
  [/\b(cedi|exchange rate|forex|dollar)\b/i, 3],
  [/\b(tax(es)?|vat|levy|levies|gra|e-?levy)\b/i, 3],
  [/\b(mobile money|momo|payments?)\b/i, 2],
  [/\b(exports?|imports?|afcfta|trade)\b/i, 2],
  [/\b(budget|treasury bills?|t-?bills?|bonds?|stock exchange|gse)\b/i, 2],
  [/\b(jobs?|wages?|salar(y|ies)|ssnit)\b/i, 1],
  [/\b(electricity|tariffs?|utilities)\b/i, 1],
];

export interface RankedItem {
  item: SourceItem;
  score: number;
  world: World;
}

const FINANCE_PATTERN =
  /\b(treasury bills?|t-?bills?|bonds?|shares?|stocks?|stock exchange|gse|invest(ment|ing|ors?)?|dividends?|mutual funds?)\b/i;

/** The world a story belongs to: Investment & Banking for markets and investing, else Business. */
export function worldFor(item: Pick<SourceItem, "title" | "summary">): World {
  return FINANCE_PATTERN.test(`${item.title} ${item.summary}`) ? "INVESTMENT_BANKING" : "BUSINESS";
}

/**
 * Relevance score: topic matches, +2 for official sources, minus up to 3 as
 * the story ages over 72 hours. Rounded to one decimal.
 */
export function scoreItem(item: SourceItem, now: Date): number {
  const text = `${item.title} ${item.summary}`;
  let score = 0;
  for (const [pattern, weight] of RELEVANCE_TERMS) if (pattern.test(text)) score += weight;
  if (approvedSourceFor(item.url)?.official) score += 2;
  const hours = Math.max(0, (now.getTime() - item.publishedAt.getTime()) / 3_600_000);
  score -= Math.min(3, (hours / 72) * 3);
  return Math.round(score * 10) / 10;
}

/** Stories scoring below this are not worth a Daily Pulse. */
export const MIN_SCORE = 3;

export function rankItems(
  items: readonly SourceItem[],
  now: Date,
  limit: number,
): { shortlisted: RankedItem[]; skipped: Skip[] } {
  const ranked = items
    .map((item) => ({ item, score: scoreItem(item, now), world: worldFor(item) }))
    .sort(
      (a, b) => b.score - a.score || b.item.publishedAt.getTime() - a.item.publishedAt.getTime(),
    );
  const shortlisted: RankedItem[] = [];
  const skipped: Skip[] = [];
  for (const r of ranked) {
    if (r.score < MIN_SCORE) {
      skipped.push({ url: r.item.url, reason: "OFF_TOPIC", detail: `score ${r.score}` });
    } else if (shortlisted.length >= limit) {
      skipped.push({ url: r.item.url, reason: "BELOW_CUTOFF", detail: `score ${r.score}` });
    } else {
      shortlisted.push(r);
    }
  }
  return { shortlisted, skipped };
}

/* ---------- Stage 3: what the drafter must return ---------- */

export const DrafterOutputSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    headline: z.string().trim().min(1).max(140),
    text: z.string().trim().min(1).max(600),
    whatThisMeansForYou: z.string().trim().min(1).max(300),
    quiz: z
      .object({
        prompt: z.string().trim().min(1).max(300),
        options: z.array(z.string().trim().min(1).max(120)).min(2).max(4),
        correctIndex: z.number().int().min(0).max(3),
        explanation: z.string().trim().min(1).max(400),
      })
      .refine((q) => q.correctIndex < q.options.length, "correctIndex is not an option"),
    facts: z
      .array(
        z.object({
          text: z.string().trim().min(1).max(400),
          aboutLivingPerson: z.boolean().default(false),
        }),
      )
      .min(1)
      .max(10),
  })
  .strict();
export type DrafterOutput = z.infer<typeof DrafterOutputSchema>;

/**
 * Stage 5 starts here: every fact becomes a claim for an editor to check.
 * Anything with a number is a statistic (needs 2 independent sources); claims
 * about living people always need a person to verify them.
 */
export function claimKindFor(fact: { text: string; aboutLivingPerson?: boolean }): ClaimKind {
  if (fact.aboutLivingPerson) return "LIVING_PERSON";
  if (/\d/.test(fact.text)) return "STATISTIC";
  return "OTHER";
}

/** Builds the AI drafts inbox payload. Nothing here can publish a card. */
export function toAiDraft(
  output: DrafterOutput,
  ranked: RankedItem,
  meta: { model: string; promptVersion: string },
): AiDraftInput {
  const { item, world } = ranked;
  return {
    type: "DAILY_PULSE",
    title: output.title,
    body: {
      headline: output.headline,
      text: output.text,
      whyItMatters: output.whatThisMeansForYou,
    },
    worlds: [world],
    level: "BEGINNER",
    estimatedSeconds: 45,
    sourceName: item.publisher.slice(0, 120),
    sourceUrl: item.url,
    disclaimer: world === "INVESTMENT_BANKING" ? FINANCE_DISCLAIMER : null,
    questions: [output.quiz],
    claims: output.facts.map((f) => ({
      text: f.text,
      kind: claimKindFor(f),
      sources: [item.url],
    })),
    ai: { model: meta.model, promptVersion: meta.promptVersion },
  };
}
