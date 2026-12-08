# `@sankofa/web`

Sankofa's **Next.js App Router (TypeScript)** web application, hosting:
1. The internal **Admin Dashboard (CMS)**.
2. The initial modular **`/api/v1` REST backend** (designed for future extraction into a standalone Node.js service).
3. The **Prisma schema and migrations** targeting Supabase-hosted PostgreSQL.

## Local Development

1. Copy the root `.env.example` to `apps/web/.env.local` and configure your database and Firebase variables.
2. Generate the Prisma client:
   ```bash
   pnpm --filter @sankofa/web prisma:generate
   ```
3. Start the dev server:
   ```bash
   pnpm dev:web
   ```
4. Verify the health endpoint:
   ```bash
   curl http://localhost:3000/api/v1/health
   ```

## Scripts

- `pnpm --filter @sankofa/web dev` — Run local dev server
- `pnpm --filter @sankofa/web build` — Production Next.js build
- `pnpm --filter @sankofa/web lint` — ESLint check
- `pnpm --filter @sankofa/web typecheck` — Strict TypeScript check
- `pnpm --filter @sankofa/web test` — Run unit tests (Vitest)
- `pnpm --filter @sankofa/web prisma:generate` — Generate Prisma client
- `pnpm --filter @sankofa/web prisma:validate` — Validate Prisma schema
