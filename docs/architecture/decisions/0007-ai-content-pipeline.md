# ADR 0007: AI Content Pipeline with Swappable Parts

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

The content pipeline (docs/ai/content-pipeline.md) gathers stories from approved sources, filters
and ranks them, drafts Daily Pulse cards with versioned prompts, and sends them to editors.
We don't have news API or AI model accounts yet, but want the flow built and tested now so that
turning it on later is a configuration change, not a rewrite. ADR 0005 already gives drafts a way
in: `POST /api/v1/internal/ai-drafts`, which only ever creates Drafts.

## Decision

1. **Ports and adapters.** `SourcePort` (fetch candidate items) and `DrafterPort` (turn a rendered
   prompt into JSON) live in `apps/web/src/modules/pipeline`. Today there are only test stand-ins:
   `StubSource` (fixed sample stories, including ones that must be filtered out) and `StubDrafter`
   (rule-based, titles start with "[Test]"). `CONTENT_PIPELINE_SOURCES` and
   `CONTENT_PIPELINE_DRAFTER` choose the parts; the stubs are refused in production, and an empty
   setting is a configuration error rather than a silent no-op.
2. **Filtering and ranking are plain code** (`pipeline.domain.ts`), not model calls, so they are
   cheap, testable and explainable: an allow-list of approved source domains
   (`approved-sources.ts`), a gossip/clickbait block-list, title-similarity de-duplication that
   prefers official sources, "already drafted" detection across copies of a story, and a relevance
   score for Ghanaian SME topics with an official-source bonus and age decay.
3. **Prompts are versioned in code** (`prompt-templates.ts`, e.g. `daily-pulse@2026-12-08`) and
   carry the editorial rules. Released versions are never edited; every draft records model and
   prompt version.
4. **Model output is untrusted.** It must match `DrafterOutputSchema` before anything is saved.
   Every fact it lists becomes a claim (numbers → statistic needing 2 sources, living people →
   human check), credited to the source URL, so the existing fact-check gate applies.
5. **Runs are triggered** by `POST /api/v1/internal/pipeline/run` with the pipeline secret (for a
   daily cron), support `dryRun`, return a report of what was drafted and why each item was skipped,
   and are audit-logged as `pipeline.run`. A failing source or bad draft is reported, never fatal.
   Nothing the pipeline makes can skip editor approval.

## Consequences

- Adding a real source or model means writing one adapter and registering its id in
  `pipeline.config.ts`; the rest is unchanged and already tested.
- Choosing a news provider, an AI model and a scheduler is still open and needs accounts.
