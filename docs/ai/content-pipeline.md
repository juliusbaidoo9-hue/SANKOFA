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
| **4. Media** | AI (automated) | Produce voiceovers, captions, and videos end to end with AI tooling (see Section 7). No manual video editing is planned; the human gate is the editor approval in Stage 6. |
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

## 6. Launch Legends (Planned)

The founder's first named legends for story content and Netflix-style trailers (for example, *how Dangote became Nigeria's sugar giant*):

| Legend | Region | Notes |
| :--- | :--- | :--- |
| J.P. Morgan | Global | Banking and finance history |
| The Rothschild family | Global | Banking dynasty |
| Aliko Dangote | Africa (Nigeria) | Living person: verified public facts only |
| Kwame Despite (Osei Kwame Despite) | Ghana | Living person: verified public facts only |

Each legend profile should cover who they were, when and how they rose, what they did (right and wrong), and what they were like, tied to an MBA framework (for example McKinsey 7S). All rules in Section 3 apply, especially the living-people and imagery rules.

---

## 7. AI Video Production Pipeline (Planned)

Founder direction (2026-12-08): video is produced and edited end to end by AI, kept lean on cost.

- **Orchestration:** n8n (cloud instance named `sankofa`) runs the workflow from approved script to finished video.
- **Rendering:** Creatomate templates assemble real photos, captions, and voiceover into vertical (9:16) videos.
- **Voice:** OpenAI text-to-speech (chosen over a paid ElevenLabs subscription).
- **Style:** Real photos of the people and places with voiceover, never cartoon animation or AI-looking imagery.
- **Guardrails:** Only scripts that have passed fact-check and editor approval are sent for rendering, and the finished video returns to the CMS for a final editor check before scheduling. Nothing auto-publishes (Section 8).
- **Integration (to design later):** n8n calls an authenticated internal `/api/v1` endpoint to fetch approved scripts and to upload finished media. The n8n and Creatomate credentials live in n8n, never in the mobile app.

---

## 8. Engineering Implementation Notes

- **Prompt templates must be versioned** in source control or database records so every AI-generated draft records which model and prompt version produced it.
- **No direct auto-publish in MVP:** Even when scheduled jobs generate drafts, nothing bypasses the CMS status gate into `Published`.
- **Execution architecture:** For MVP, scheduled pipeline jobs can be triggered via authenticated internal endpoints or lightweight cron invocations against the modular backend service layer. Heavy media/LLM batch workers are deferred until actual throughput justifies a separate worker process.
- **Quality metric:** Track content accuracy via user-reported errors per 1,000 published items (`errors / 1,000 items`).
