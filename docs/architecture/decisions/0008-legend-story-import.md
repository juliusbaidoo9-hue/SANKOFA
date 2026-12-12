# ADR 0008: Legend Story videos reach the CMS through a Notion handoff

- Status: Accepted (Julius, 12 Dec 2026)
- Builds on: ADR 0005 (AI drafts inbox), ADR 0007 (AI content pipeline)

## Context

The n8n Cloud workflow "Sankofa Daily Video Pipeline" renders Legend Story videos from the
Notion "Video Queue" database and saves each video link back to Notion. The CMS only runs
locally for now, so n8n Cloud cannot post to `POST /api/v1/internal/ai-drafts`, and we do
not want to expose a local CMS (with dev sign-in) to the internet.

## Decision

- n8n marks each finished video `CMS status = Waiting` in Notion. Nothing else changes there.
- `pnpm --filter @sankofa/web content:import-legend-stories` (in `apps/web/scripts`) reads the
  waiting rows with a Notion internal integration token, builds a `STORY_TRAILER` AI draft
  (`body.mediaUrl` = the video) and posts it to the running CMS's AI drafts endpoint. It marks
  each row Imported or Failed, with the reason in `CMS note`.
- Story text uses the row's `Card text` when filled in; otherwise the script is fitted to the
  600-character limit by dropping the spoken call to action and middle sentences, keeping the
  opening and the closing lesson. `Living person` adds a `LIVING_PERSON` claim, so a person must
  verify the facts before the card can be published (editorial rule).
- AI drafts accept an optional `externalId` (`notion:<page id>`). Sending the same id again
  returns the existing card (`200`, `duplicate: true`), so re-runs never create duplicates.

## Consequences

- Nothing is exposed publicly; someone runs one command while the CMS is up.
- Once the CMS is deployed, n8n can post to the endpoint directly with the same payload and
  `externalId`, and this script becomes optional.
- The importer needs `NOTION_TOKEN` and `NOTION_VIDEO_QUEUE_ID` (script-only, never shipped to clients).
