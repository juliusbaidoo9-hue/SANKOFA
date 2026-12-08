# Sankofa Web & Backend — Application Agent Instructions (`apps/web`)

> **Extends:** Root [`AGENTS.md`](../../AGENTS.md). Read the root instructions, `docs/architecture/backend-architecture.md`, and `docs/engineering/security.md` before making changes here.

---

## 1. Scope of `apps/web`

`apps/web` is a **Next.js App Router (TypeScript)** application that currently serves two responsibilities:
1. **Internal Administration Dashboard (CMS)** — editorial workflows, AI drafts review, user/role management, and analytics.
2. **Initial `/api/v1` REST Backend** — modular backend powering both `apps/mobile` and the web admin UI.

---

## 2. Modular Backend Rules (Strict Separation)

`apps/web` is structured so the backend can be extracted into a standalone Node.js service later:

- **`src/app/api/v1/**/route.ts` (HTTP Layer):**
  - Must remain thin adapters: parse input → validate with `@sankofa/contracts` Zod schemas → authenticate/authorise → invoke a service in `src/modules/**` → return formatted JSON.
  - Register every new `/api/v1` endpoint and its request/response schemas in `src/infrastructure/openapi/spec.ts` so Swagger UI (`/docs`) and `/api/v1/openapi.json` remain accurate.
  - **Forbidden:** Direct Prisma queries, business rules, or multi-step orchestration inside route handlers.
- **`src/modules/<domain>/`:**
  - `*.domain.ts`: Pure business logic and domain types (no `next/server`, no Prisma).
  - `*.service.ts`: Use-case orchestration, RBAC checks, transaction boundaries.
  - `*.repository.ts`: Prisma data access accepting optional `Prisma.TransactionClient`.
  - **Forbidden:** Importing `next/server`, `next/headers`, or `next/navigation` inside `src/modules/**`, `src/infrastructure/**`, or `src/shared/**` (except explicit HTTP response mappers in `src/shared/http` if separated).
- **`src/infrastructure/`:**
  - `database/prisma.ts`: Single server-only PrismaClient instance.
  - `firebase/admin.ts`: Single server-only Firebase Admin SDK initialisation and ID token verification.
  - `storage/`: Media storage adapter boundary.

---

## 3. Prisma & Database Rules

- Schema lives at `apps/web/prisma/schema.prisma`.
- PostgreSQL (Supabase-hosted) is the single source of truth.
- Always configure both `DATABASE_URL` (pooled runtime) and `DIRECT_URL` (direct migrations).
- Use `prisma.$transaction` for multi-write invariants (e.g., quiz completion + XP award + streak update; content status change + audit log).
- Keep `AuthIdentity` (`firebaseUid` unique) separated from `User` / `UserProfile` data.
- Never run `prisma db push` or destructive migrations against staging or production. Always create reviewed migrations via `prisma migrate dev` and apply via `prisma migrate deploy`.

---

## 4. Authentication & Authorisation Rules

- Verify Firebase ID tokens server-side using `src/infrastructure/firebase/admin.ts`.
- Never trust client-supplied roles or user IDs. Resolve the actor's `User` and `role` from PostgreSQL.
- Enforce RBAC in application services via `src/shared/authorization`.
- Log all admin/editorial mutations and sensitive lookups to the audit log once implemented.

---

## 5. Admin UI & Design Rules

- Keep the Admin CMS editorial, calm, fast, and uncluttered—prioritise clear tables, content status badges, and readable forms over decorative widgets.
- Never import server-only modules (`prisma`, `firebase-admin`) into `'use client'` components.

---

## 6. Verification Before Completing Work

Run from repository root:
- `pnpm --filter @sankofa/web typecheck`
- `pnpm --filter @sankofa/web lint`
- `pnpm --filter @sankofa/web test`
- `pnpm --filter @sankofa/web build`
