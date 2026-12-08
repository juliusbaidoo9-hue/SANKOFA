# ADR 0005: Editorial Workflow, Fact-Check Gate and AI Drafts Inbox

- **Status:** Accepted
- **Date:** 2026-12-08

## Context

`docs/ai/content-pipeline.md` requires that AI only drafts, people approve, every number is checked
against 2 independent sources, claims about living people are verified by a person, and every
status change is audit-logged. Phase 1 has no worker process or scheduler beyond simple cron calls.

## Decision

1. **One content table, one state machine.** AI drafts are ordinary `content_cards` rows with
   `origin = AI` (plus `ai_model` and `ai_prompt_version`). The "AI drafts inbox" is a filtered view.
   Moves are `Draft → In review → Approved → Scheduled | Published`, with Request changes, Reject,
   Back to draft, Archive and Restore. Rules live in `modules/content/editorial.domain.ts`.
2. **Only Draft and In review cards can be edited**, so what was approved is what goes live.
3. **Publish gate** (`checkReadiness`) runs on Approve, Schedule and Publish: valid body for the
   card type, quiz cards have a question, Daily Pulse credits and links a source, Investment &
   Banking cards carry the "not financial advice" disclaimer, and every listed fact
   (`content_claims`) is Verified by a person, with numbers backed by 2 different websites.
   AI Daily Pulse drafts must list their facts. Editing a fact sends it back to Unchecked.
4. **Scheduling without a job runner.** A Scheduled card's `published_at` is its go-live time; the
   feed treats `SCHEDULED` with `published_at <= now` as live. No cron or worker is needed.
5. **Audit log.** `audit_logs` records every create, edit, move and fact verdict in the same
   transaction as the change. Entries keep `actor_id = NULL` after an account is purged.
6. **Pipeline intake** is `POST /api/v1/internal/ai-drafts` with a shared secret
   (`CONTENT_PIPELINE_SECRET`). Drafts always land as Draft. The gathering/drafting job itself is
   not built yet.
7. **Roles.** EDITOR and ADMIN write; MODERATOR reads; others get 403. Roles are granted with the
   `admin:grant-role` script until a user-management screen exists.
8. **Local sign-in without Firebase.** `Bearer dev:<email>` is accepted only when
   `DEV_AUTH_ENABLED=true` and `NODE_ENV` is not production (production refuses the setting).

## Consequences

- The CMS UI is a client-side app under `/admin` that talks only to `/api/v1/admin/*`, so the API
  stays the single source of rules and could move to a separate backend later.
- Scheduled cards keep the `SCHEDULED` status after going live; the API reports `isLive` for display.
- Not yet built: media upload (cards take a media link), user/role screen, the AI gather/draft job,
  and a calendar view (the Scheduled tab lists go-live times).
