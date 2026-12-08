# Sankofa — AI-Assisted Content Pipeline

> **Source:** Section 16 (*Content engine — AI agents plus humans*), Section 11 (*Sankofa Weekly*), and Section 17 (*Admin dashboard*) of `Sankofa — App Product & Technical Specification.pdf`.

---

## 1. Overview

Sankofa's value proposition depends on delivering fresh, accurate, African-contextual business learning every day without requiring users to post. To achieve daily consistency at startup scale without sacrificing credibility, Sankofa uses a **7-stage AI-assisted, human-approved editorial pipeline**.

AI drafts and assists; **human editors remain accountable for quality, accuracy, and publication.**

---

## 2. Seven-Stage Editorial Pipeline

| Stage | Actor | Responsibilities |
| :--- | :--- | :--- |
| **1. Gather** | AI (scheduled daily) | Pull candidate items from approved sources only: licensed news APIs, Bank of Ghana, Ghana Statistical Service (GSS), Ghana Revenue Authority (GRA), Ghana Stock Exchange (GSE), approved business publications, public-domain biographies, and public insight reports from expert firms (KPMG, Deloitte, PwC). |
| **2. Filter & Rank** | AI | Score candidate relevance to African SME owners and operators; discard gossip, sensationalism, clickbait, and duplicate stories. |
| **3. Draft** | AI | Generate structured drafts using versioned prompt templates: Daily Pulse cards (headline, 3 key points, "What this means for you", quiz question), Story scripts (hook, story, framework, application), Skill Bites, Sankofa Weekly magazine drafts, and (Phase 3) translations. |
| **4. Media** | AI-assisted + Human | Generate draft voiceovers, captions, and simple motion graphics; human video creators polish Series trailers and flagship episodes. |
| **5. Fact-Check** | AI + Human | Cross-check all numbers and statistics against at least **2 independent sources**; automatically flag any factual claims about living people for strict human verification. |
| **6. Approve** | Human Editor | Mandatory editor approval for all stories, scenarios, expert content, and magazine issues. Daily news items (Daily Pulse) enter the AI drafts inbox and must be reviewed (or spot-checked per editorial SLA once trust thresholds are established; for MVP, all items pass through editor approval). |
| **7. Publish & Personalise** | System (CMS) | Schedule approved items into the feed calendar with structured metadata tags (`world`, `industry`, `level`, `framework`) and source links. |

---

## 3. Editorial & Legal Content Rules (Non-Negotiable)

1. **Original wording always:** Never copy or closely paraphrase third-party articles.
2. **Credit and link sources:** Every Daily Pulse, stat, and report-backed card must carry explicit source attributions and links.
3. **No copyrighted business cases:** Never copy Harvard Business School or other copyrighted case studies. Extract only the universal business dilemma/framework, then author original African characters, settings, and realistic local details.
4. **Living people policy:** Publish verified public facts only when referencing living founders, executives, or public figures. Flag all claims about living people during fact-checking.
5. **Educational boundary (no advice):** Teach business and financial concepts only—never give specific buy/sell investment recommendations, legal advice, or medical advice. Investment and banking lessons must carry the disclaimer: *"Educational content, not financial advice."*
6. **Imagery integrity:** Use real documentary-style photography of African business people and places (licensed or public domain for legends). Do not publish AI-generated or generic stock-looking imagery in final user-facing content.

---

## 4. Content Lifecycle States (CMS)

Every content item moves through an explicit, auditable state machine in the Admin CMS:

```
Draft ──► In review ──► Approved ──► Scheduled ──► Published
   ▲          │
   └──────────┘ (Editor requests revisions / rejects)
```

- AI-generated items land in the **AI Drafts Inbox** with status `Draft` or `In review`.
- Only users with `EDITOR` or `ADMIN` roles can transition an item to `Approved`, `Scheduled`, or `Published`.
- Every status transition is audit-logged with actor ID and timestamp.

---

## 5. Launch Content Buffer & Cadence

- **Pre-launch buffer target:**
  - ~30 story episodes / story scripts
  - ~60 skill lessons (Skill Bites & Framework cards)
  - A curated quiz bank
  - 2–3 months of scheduled evergreen content
- **Ongoing cadence:** Weekly batch production for evergreen/deep-dive content plus daily pipeline runs for Daily Pulse.
- **Sankofa Weekly (Phase 2):** AI drafts the Monday issue from the week's top daily feed items; a human editor rewrites, fact-checks, and approves before Monday drop.

---

## 6. Engineering Implementation Notes

- **Prompt templates must be versioned** in source control or database records so every AI-generated draft records which model and prompt version produced it.
- **No direct auto-publish in MVP:** Even when scheduled jobs generate drafts, nothing bypasses the CMS status gate into `Published`.
- **Built (stand-in parts):** `apps/web/src/modules/pipeline` runs gather → filter & rank → draft → AI drafts inbox via `POST /api/v1/internal/pipeline/run` (see ADR 0007). Only test stand-ins exist for sources and the model until accounts are set up.
- **Execution architecture:** For MVP, scheduled pipeline jobs can be triggered via authenticated internal endpoints or lightweight cron invocations against the modular backend service layer. Heavy media/LLM batch workers are deferred until actual throughput justifies a separate worker process.
- **Quality metric:** Track content accuracy via user-reported errors per 1,000 published items (`errors / 1,000 items`).
  - Built: learners send `POST /api/v1/cards/{cardId}/reports` (reason: wrong fact, out of date, typo, broken link, offensive, other). One report per learner per card; sending again reopens it. Editors never see who sent it.
  - The CMS **Reports** page lists open reports; editors confirm or dismiss each one (audit-logged). An open report also shows on the card editor.
  - Score = cards with a confirmed *error* report (wrong fact, out of date, typo, broken link) in the last 30 days, per 1,000 live cards (`GET /api/v1/admin/quality`). Offensive or "other" reports are handled but don't count as accuracy errors.
