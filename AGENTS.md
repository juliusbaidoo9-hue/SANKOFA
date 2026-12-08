# Sankofa — Root Engineering & Agent Instructions

This document defines the shared engineering standards, architectural guardrails, and product rules for the **Sankofa** monorepo.

> **Instruction Hierarchy:** Application-specific instructions in `apps/web/AGENTS.md` and `apps/mobile/AGENTS.md` **extend** this root document—they do not replace or override it. When working inside an application, read both this file and that application's `AGENTS.md`.

---

## 1. Mandatory Reading Before Implementation

Before designing or implementing any feature, read the relevant product and architecture documentation:

1. **Product & Scope (extracted from the original proposal PDFs, which have since been removed):**
   - `docs/product/product-brief.md`
   - `docs/product/mvp-scope.md` *(enforce strict Phase 1 vs Phase 2/3 boundaries)*
   - `docs/product/roadmap.md`
   - `docs/ai/content-pipeline.md` *(for any content, editorial, or AI work)*
2. **Architecture & Engineering:**
   - `docs/architecture/system-architecture.md`
   - `docs/architecture/backend-architecture.md`
   - `docs/architecture/mobile-architecture.md`
   - `docs/architecture/decisions/` *(ADRs)*
   - `docs/engineering/coding-standards.md`
   - `docs/engineering/security.md`
   - `docs/engineering/environments.md`

---

## 2. Product Context

**Sankofa** (*"An MBA in your pocket. Scroll smarter, build your business."*) is a free, social-media-style business learning platform focused initially on Ghanaian and African SME owners and entrepreneurs.

- **Strict phase discipline:** Do not silently pull Phase 2/3 features (Series video player, full Learn tracks, Business Simulator, Anonymous Forum, AI Coach chat, Sankofa Weekly, Live Quiz Battles, Virtual Portfolio, iOS launch) into Phase 1 (MVP) unless explicitly instructed.
- **Editorial integrity:** All content must use original wording, credit sources, avoid copying copyrighted business cases, use verified public facts about living people, and display educational disclaimers on finance/investment material.

---

## 3. Approved Architecture Decisions (Do Not Reopen Without a Blocker)

- **Monorepo:** Single `pnpm` workspace (`apps/web`, `apps/mobile`, `packages/contracts`, `packages/config`).
- **Mobile (`apps/mobile`):** React Native (Expo) + TypeScript, Android-first, iOS-ready.
- **Web & Initial Backend (`apps/web`):** Next.js App Router + TypeScript, hosting both the Admin CMS and the versioned `/api/v1` REST API.
- **Modular Backend:** Business logic must **never** live in Next.js route handlers. Keep HTTP adapters, application services, pure domain rules, Prisma repositories, and infrastructure adapters cleanly separated for eventual extraction to a standalone Node.js backend.
- **Auth:** Firebase Authentication on clients; Firebase Admin SDK token verification on the server. Sankofa owns user profiles, roles, and application data in PostgreSQL.
- **Database:** Supabase-hosted PostgreSQL + Prisma ORM (owned exclusively by `apps/web`).
- **Validation:** Zod schemas shared via `@sankofa/contracts`.
- **Deployment:** Docker + Coolify.
- **No premature infrastructure:** Do not introduce Supabase Edge Functions, Redis, message queues, separate workers, or microservices unless an actual MVP requirement justifies them.

---

## 4. Coding Standards & Workspace Boundaries

- Strict TypeScript everywhere (`strict: true`, no `any`).
- **Strict dependency isolation:**
  - `packages/contracts` must remain pure, runtime-agnostic TypeScript + Zod.
  - `apps/mobile` must **never** import Prisma, `firebase-admin`, or `apps/web` internals.
  - Never expose server-only credentials or database URLs to mobile or browser clients.
- Follow `docs/engineering/coding-standards.md` for naming, formatting, and testing.

---

## 5. Security Rules (Non-Negotiable)

- Verify Firebase ID tokens server-side via Firebase Admin SDK on every protected route.
- Enforce role-based access control (`LEARNER`, `VERIFIED_EXPERT`, `EDITOR`, `MODERATOR`, `ADMIN`) and resource ownership server-side—never trust client-supplied user IDs or roles.
- Validate all API inputs with Zod.
- Return safe, structured API error payloads only; never expose stack traces, SQL/Prisma internals, or secrets.
- Never commit `.env` files, private keys, or credentials.
- Record audit logs for admin/editorial mutations and sensitive identity lookups.

---

## 6. Design Direction

Sankofa must be designed **feature-by-feature and UI-by-UI** with the Brand Guide v1.3 typography (**Poppins** for headlines and titles, **Inter** for body text and labels, **ADLaM Display** for the logotype only) and a unified, uncluttered vertical-swipe (Reels/TikTok) feel on mobile. Do **not** copy the old non-technical PDF mockups or serif layouts.

- **Palette (Brand Guide v1.3):** Navy `#0B1F3A`, Coral `#FF6F61`, Mint `#3EB489`, Cream `#F4F1EA`, White `#FFFFFF`. Coral and mint fail 4.5:1 as text on cream/white, so use them as text only on navy; on light surfaces use the darker text tokens in `apps/mobile/src/theme/tokens.ts`. Coral buttons take navy labels.
- **Avoid:** Crowded screens, excessive cards, decorative clutter, random icons, gratuitous gradients, glow effects, overly complex dashboards, and generic AI-generated layouts.
- **Accessibility:** Minimum 4.5:1 contrast ratio, 44x44 tap targets, scalable typography, and captions on video.

---

## 7. Testing Expectations

- Write unit tests for pure domain logic (gamification math, editorial state transitions, RBAC guards) and contract schemas.
- Write service/API tests verifying authentication (`401`), authorisation (`403`), validation (`400`), and success paths.
- Never run tests against production databases.

---

## 8. Git Discipline & Mandatory Branching Rule (Hard Rule)

Two developers actively collaborate on this repository. To prevent merge conflicts and overwritten work, every human engineer and AI agent **MUST** follow these rules without exception:

1. **Never work directly on `main`:** Whenever you are given any task (feature, bug fix, refactor, or docs update), you **MUST** first sync `main` and create a new branch from `main` before editing files:
   ```bash
   git fetch origin
   git checkout main
   git pull --ff-only origin main
   git checkout -b <type>/<short-kebab-description>
   ```
   Allowed branch prefixes: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`.
2. **Never push directly to `main`:** Push your feature branch (`git push -u origin <branch-name>`) and merge via Pull Request. Only push directly to `main` if the user explicitly instructs you to do so.
3. **No automatic commits:** Do not commit or push automatically unless explicitly asked by the user.
4. **No destructive Git operations:** Never force-push (`git push --force`), rebase shared branches, or run hard resets on shared history.
5. **Keep branches & commits small:** Scope each branch and commit to a single task so PRs stay easy to review and conflict-free.

---

## 9. Definition of Done

A change is done only when:
1. It respects MVP/phase scope and approved architecture boundaries.
2. `pnpm typecheck`, `pnpm lint`, and `pnpm test` pass for affected workspaces.
3. Build succeeds where applicable (`pnpm --filter @sankofa/web build`).
4. Any new environment variables are documented in `.env.example` and `docs/engineering/environments.md`.
5. Any new architectural decisions are recorded in `docs/architecture/decisions/`.
