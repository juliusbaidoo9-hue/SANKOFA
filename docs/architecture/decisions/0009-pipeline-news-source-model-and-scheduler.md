# ADR 0009: Real News Source, AI Model and Scheduler for the Content Pipeline

- **Status:** Accepted (pending accounts: Anthropic API key, Railway cron service)
- **Date:** 2026-12-12
- **Builds on:** ADR 0007 (pipeline with swappable parts)

## Context

ADR 0007 built the Daily Pulse pipeline with test stand-ins only and left three choices open: a
news source, an AI model and a scheduler. Sankofa needs Ghanaian/African business news that small
business owners care about (rates, prices, cedi, tax, trade), already limited to an allow-list of
approved publishers (`approved-sources.ts`). The app is being deployed on Railway.

## Decision

1. **News source: the approved publishers' own business RSS feeds** (`RssFeedSource`), free and
   with no account. Defaults: MyJoyOnline business, Citi Newsroom business and B&FT.
   `CONTENT_PIPELINE_RSS_FEEDS` replaces the list without a code change. Each feed is its own
   source, so the run report names a feed that fails and the others still run. Only the headline
   and the feed's short summary are read; the card is written in original words and credits and
   links the article. Paid aggregators (NewsData.io, NewsAPI and similar) were not chosen: they
   mostly return the same Ghanaian sites, cost money, and add a licence to check. One can be added
   later as another `SourcePort` if feed coverage proves thin. Official sources (Bank of Ghana,
   GSS, GRA) publish few or no feeds; adding them is follow-up work.
2. **AI model: Claude via the Anthropic API** (`ClaudeDrafter`, official `@anthropic-ai/sdk`),
   default `claude-opus-5-5`, overridable with `CONTENT_PIPELINE_MODEL`. One request per story,
   structured JSON output (`output_config.format`), adaptive thinking at `medium` effort, and the
   server-side refusal fallback (`fallbacks: "default"`). The reply is still checked against
   `DrafterOutputSchema` before saving, as ADR 0007 requires. Estimated cost: roughly US$0.05–0.10 per
   card (US$4 / US$20 per million input/output tokens), so under about US$15 a month at 5 cards a
   day. `CONTENT_PIPELINE_MODEL=claude-sonnet-5-5` halves that if quality holds.
3. **Scheduler: a Railway cron service** in the same project running
   `node apps/web/scripts/run-content-pipeline.ts` (`content:run-pipeline`) daily, e.g.
   `0 5 * * *` (05:00 GMT, Ghana time). The script calls `POST /api/v1/internal/pipeline/run`
   with `CONTENT_PIPELINE_SECRET`, prints the report and exits non-zero on failure. No new
   infrastructure: no queue or worker, the run still happens inside the CMS.
4. **Defaults instead of a required setting.** With `CONTENT_PIPELINE_SOURCES` and
   `CONTENT_PIPELINE_DRAFTER` empty, production uses `rss` + `claude`, and other environments use
   the stubs (and `claude` only when `ANTHROPIC_API_KEY` is set). This replaces ADR 0007's "empty
   setting is a configuration error". Production still refuses the stubs, and `claude` without a
   key is a configuration error, so nothing runs silently with test parts.

## Consequences

- To go live: set `ANTHROPIC_API_KEY` and `CONTENT_PIPELINE_SECRET` on the CMS service, and add
  the cron service with `SANKOFA_CMS_URL` and the same secret.
- Feeds change or break without notice; the run report shows it per feed, and the list is an
  environment setting.
- Every draft still lands as Draft and needs fact-check and editor approval.
