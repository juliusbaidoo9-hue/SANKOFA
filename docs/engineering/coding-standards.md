# Sankofa — Coding Standards

## 1. TypeScript Discipline

- **Strict mode everywhere:** `strict: true`, `noUncheckedIndexedAccess: true`, and `noImplicitOverride: true` across all workspaces.
- **No `any`:** Use `unknown` and narrow with Zod or type guards. Only use explicit escape hatches with an inline comment explaining why.
- **Explicit API boundaries:** Every `/api/v1` request payload, query parameter set, and response DTO must be backed by a Zod schema in `@sankofa/contracts`.
- **Server-only guards:** Mark server-only backend modules (`infrastructure/database`, `infrastructure/firebase`) so they cannot be imported into client bundles or `apps/mobile`.

## 2. Architecture & Modularity

- **Thin route handlers:** Next.js route handlers parse/validate input, authenticate/authorise, call a single service method, and return a formatted HTTP response. No business logic or Prisma queries inside `src/app/api/**`.
- **Pure domain rules:** Keep business rules (XP calculations, level thresholds, streak logic, content state transitions) in pure TypeScript functions free of framework/ORM imports.
- **Dependency hygiene:** Do not add new packages without clear justification. Keep `apps/mobile` lean to stay under the **40 MB** app size target.
- **No premature abstractions:** Prefer clear, explicit code over generic base classes or speculative utilities.

## 3. Naming & File Conventions

- Directories and files: `kebab-case` (e.g., `health.service.ts`, `auth-identity.repository.ts`), except React components which may use `PascalCase.tsx`.
- Database tables & columns: `snake_case` in PostgreSQL via Prisma `@@map` / `@map`, with idiomatic `PascalCase` models and `camelCase` fields in TypeScript.
- Environment variables: `SCREAMING_SNAKE_CASE`. Client-safe variables must be explicitly prefixed (`NEXT_PUBLIC_*` for web, `EXPO_PUBLIC_*` for mobile).

## 4. Formatting & Linting

- Editor settings are enforced via root `.editorconfig` (2-space indentation, UTF-8, LF line endings, trailing newline).
- Linting via ESLint; formatting via Prettier (configured in `packages/config` and root scripts).
- All code must pass `pnpm lint`, `pnpm typecheck`, and `pnpm test` before merging.

## 5. Testing Standards

- **Domain rules:** Unit-tested with high coverage for edge cases (XP math, streak freeze boundaries, RBAC checks, content status transitions).
- **Contracts:** Schema validation tests for valid and invalid payloads.
- **API & services:** Integration/service tests covering auth rejection (`401`), permission rejection (`403`), validation failure (`400`), and happy paths.
- **Never test with production databases or real user credentials.**

## 6. Git & Review Discipline

- **Mandatory Branch-from-`main` Rule:** Because multiple engineers collaborate on this repository, never implement tasks directly on `main`. Always pull the latest `main` and create a new scoped branch (`feat/<name>`, `fix/<name>`, `chore/<name>`, `docs/<name>`) before making changes, then merge via Pull Request.
- Small, focused commits and pull requests scoped to a single concern.
- Never commit `.env`, service-account JSON files, private keys, or generated build artifacts.
- Schema changes must include reviewed Prisma migration files; never edit applied migrations in place.
