import { randomUUID } from "node:crypto";
import { PipelineRunRequestSchema, type PipelineRunReport } from "@sankofa/contracts";
import { prisma } from "@/infrastructure/database/prisma";
import { ingestAiDraft } from "@/modules/content";
import { parseSchema } from "@/shared/validation/parse-schema";
import {
  DrafterOutputSchema,
  filterItems,
  normaliseUrl,
  rankItems,
  toAiDraft,
  type Skip,
} from "./pipeline.domain";
import type { PipelineDeps, SourceItem } from "./pipeline.ports";
import { findDraftedSourceUrls, recordPipelineRun } from "./pipeline.repository";
import { PROMPT_TEMPLATES, renderDailyPulsePrompt } from "./prompt-templates";

type Db = typeof prisma;

/**
 * One pipeline run: gather → filter & rank → draft → AI drafts inbox.
 * A failing source or draft is reported and skipped; it never stops the run.
 * Drafts always land as Draft and need fact-check and editor approval.
 */
export async function runPipeline(
  deps: PipelineDeps,
  rawRequest: unknown,
  db: Db = prisma,
  now: Date = new Date(),
): Promise<PipelineRunReport> {
  const request = parseSchema(PipelineRunRequestSchema, rawRequest ?? {});
  const since = new Date(now.getTime() - request.sinceHours * 3_600_000);
  const promptVersion = PROMPT_TEMPLATES.DAILY_PULSE.version;

  // Stage 1: gather.
  const gathered: SourceItem[] = [];
  const sources: PipelineRunReport["sources"] = [];
  for (const source of deps.sources) {
    try {
      const items = await source.fetchItems(since);
      gathered.push(...items);
      sources.push({ id: source.id, fetched: items.length, error: null });
    } catch (e) {
      sources.push({ id: source.id, fetched: 0, error: e instanceof Error ? e.message : "Failed" });
    }
  }

  // Stage 2: filter and rank.
  const drafted = new Set(
    (
      await findDraftedSourceUrls(
        db,
        gathered.flatMap((i) => [i.url, normaliseUrl(i.url)]),
      )
    ).map(normaliseUrl),
  );
  const filtered = filterItems(gathered, { since, alreadyDrafted: drafted });
  const ranked = rankItems(filtered.kept, now, request.maxDrafts);
  const skipped: Skip[] = [...filtered.skipped, ...ranked.skipped];

  // Stage 3: draft, then hand over to the CMS (stage 5 fact-check starts there).
  const results: PipelineRunReport["drafted"] = [];
  for (const r of ranked.shortlisted) {
    try {
      const raw = await deps.drafter.draft(renderDailyPulsePrompt(r.item, r.world), r.item);
      const output = DrafterOutputSchema.safeParse(raw);
      if (!output.success) {
        skipped.push({
          url: r.item.url,
          reason: "DRAFT_FAILED",
          detail: `Model output didn't match the card format: ${output.error.issues[0]?.message ?? "invalid"}`,
        });
        continue;
      }
      const draft = toAiDraft(output.data, r, { model: deps.drafter.model, promptVersion });
      const saved = request.dryRun ? null : await ingestAiDraft(draft, db);
      results.push({
        cardId: saved?.id ?? null,
        title: output.data.title,
        sourceUrl: r.item.url,
        score: r.score,
      });
    } catch (e) {
      skipped.push({
        url: r.item.url,
        reason: "DRAFT_FAILED",
        detail: e instanceof Error ? e.message.slice(0, 200) : "Failed",
      });
    }
  }

  const report: PipelineRunReport = {
    dryRun: request.dryRun,
    model: deps.drafter.model,
    promptVersion,
    sources,
    gathered: gathered.length,
    shortlisted: ranked.shortlisted.length,
    drafted: results,
    skipped,
  };
  if (!request.dryRun) {
    await recordPipelineRun(db, randomUUID(), {
      model: report.model,
      promptVersion,
      gathered: report.gathered,
      drafted: results.map((d) => d.cardId),
      skipped: skipped.length,
      sourceErrors: sources.filter((s) => s.error).map((s) => s.id),
    });
  }
  return report;
}
