# ADR 0001: Use a pnpm Monorepo

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Sankofa consists of multiple tightly coordinated deliverables: an Android-first React Native mobile application, a Next.js web application hosting both the Admin CMS and initial `/api/v1` backend, shared API validation contracts, and shared product/architecture documentation. Keeping these in separate repositories early on introduces version drift between API contracts and mobile clients, duplicates documentation, and slows down full-stack iteration.

## Decision

We will use a single **pnpm workspaces monorepo** structured into:
- `apps/web` — Next.js web application, Admin CMS, modular backend, and Prisma schema/migrations.
- `apps/mobile` — React Native (Expo) mobile application.
- `packages/contracts` — Shared Zod schemas and TypeScript API contracts.
- `packages/config` — Shared tooling configurations.
- `docs/` — Centralised product, architecture, engineering, and AI pipeline documentation.

Each application maintains its own `package.json`, `README.md`, and `AGENTS.md` extending the root `AGENTS.md`.

## Consequences

### Positive
- Single source of truth for `/api/v1` request/response contracts shared between backend and mobile.
- Atomic cross-stack changes and unified developer onboarding.
- Shared linting, formatting, and TypeScript standards without copy-pasting.

### Negative / Trade-offs
- Requires discipline to prevent server-only dependencies (`prisma`, `firebase-admin`) from leaking into `apps/mobile` or `packages/contracts`.
- Metro bundler (React Native) requires explicit monorepo watch/resolution configuration (supported natively by modern Expo).

## Alternatives Considered

1. **Multi-repo (separate web, mobile, and contracts repos):** Rejected due to contract publishing overhead and slower iteration during MVP.
2. **Turborepo / Nx immediately:** Deferred. Plain `pnpm` workspaces are sufficient for two apps and two lightweight packages; a task orchestrator can be added later if build times warrant it.
