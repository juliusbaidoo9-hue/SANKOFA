# Sankofa — Backend Architecture

## 1. Core Architectural Principle: Modular Monolith Ready for Extraction

Sankofa starts with **Next.js (`apps/web`)** hosting the initial REST API under `/api/v1`. However, the backend is deliberately designed as a **modular monolith** so it can be extracted into a standalone Node.js service (e.g., Fastify, Express, or NestJS) when scale, background job volume, or team topology warrants it.

**Hard Rule:** Business logic must **never** live inside Next.js Route Handlers (`src/app/api/**`).

---

## 2. Layered Module Structure

Inside `apps/web/src/`:

```
src/
├── app/
│   └── api/
│       └── v1/                 # Thin HTTP adapter layer (Next.js Route Handlers)
│           └── health/
│               └── route.ts
├── modules/                    # Domain-oriented vertical slices
│   ├── authentication/         # Token verification orchestration, session/identity linking
│   ├── users/                  # User profiles, onboarding, worlds, business profile
│   ├── content/                # Content items, frameworks, lifecycle states
│   ├── feed/                   # Feed assembly, pagination, personalisation rules
│   ├── quizzes/                # Quiz bank, submissions, scoring
│   ├── progress/               # Completions, saved items, watch/read history
│   ├── gamification/           # XP ledger, levels, streaks, streak freezes, badges
│   └── administration/         # Editorial workflows, RBAC management, audit logs
├── infrastructure/             # External systems & IO adapters
│   ├── database/               # Server-only Prisma client singleton & transaction helpers
│   ├── firebase/               # Server-only Firebase Admin SDK initialisation & verifier
│   └── storage/                # Media/object storage adapter boundary (placeholder for MVP)
└── shared/                     # Cross-cutting backend primitives
    ├── errors/                 # Typed domain/application error hierarchy & HTTP mapper
    ├── validation/             # Zod parsing helpers
    └── authorization/          # Role definitions, permission guards, RBAC helpers
```

### Layer Responsibilities

1. **HTTP / API Layer (`src/app/api/v1/**/route.ts`)**
   - Parses HTTP headers, query params, and JSON body.
   - Validates inputs using schemas from `@sankofa/contracts`.
   - Calls authentication/authorisation middleware helpers.
   - Invokes a single application service method.
   - Serialises the typed response and maps errors via `shared/errors`.
   - Contains **zero** SQL/Prisma calls and **zero** business rules.
2. **Application Services (`src/modules/<domain>/<domain>.service.ts`)**
   - Orchestrates use cases (e.g., `completeQuiz`, `approveContentItem`, `upsertUserProfile`).
   - Enforces authorisation policies and coordinates transactions across repositories.
   - Calls domain rules and infrastructure adapters.
3. **Domain / Business Rules (`src/modules/<domain>/<domain>.domain.ts`)**
   - Pure TypeScript functions and types with **no** Next.js, HTTP, or Prisma imports (e.g., XP level calculation, streak freeze eligibility, content state transitions).
   - Fast and trivial to unit-test.
4. **Data Access (`src/modules/<domain>/<domain>.repository.ts`)**
   - Encapsulates Prisma queries for that module.
   - Accepts an optional Prisma transaction client (`Prisma.TransactionClient`) so services can compose atomic multi-step writes.
5. **Infrastructure (`src/infrastructure/**`)**
   - Isolates third-party SDKs (Prisma, Firebase Admin, object storage, future LLM/FCM clients) behind narrow interfaces.

---

## 3. API Versioning & Contracts

- Every API endpoint lives under `/api/v1/...`.
- Request and response schemas are defined in `packages/contracts` using **Zod** and shared with `apps/mobile` and `apps/web` UI.
- Standard JSON response envelope:
  - Success: `{ "data": <payload>, "meta": { ... } }` (where `meta` is optional, e.g. pagination cursor/totals).
  - Error: `{ "error": { "code": "MACHINE_CODE", "message": "Safe human-readable message", "details": ... } }`.
- Breaking changes require a new version path (`/api/v2/...`) rather than silently mutating `/api/v1` payloads consumed by older Android builds.

---

## 4. Authentication & Authorisation

### 4.1 Firebase Token Verification
1. Mobile and web clients authenticate with Firebase Auth and obtain a Firebase ID token.
2. Clients send `Authorization: Bearer <idToken>` on protected `/api/v1` requests.
3. Server verifies the token using **Firebase Admin SDK** (`verifyIdToken(token, checkRevoked)`), extracting `uid`, `email`, `phone_number`, and sign-in provider metadata.
4. The backend resolves the corresponding `AuthIdentity` → `User` record in PostgreSQL.

### 4.2 Server-Side Authorisation (RBAC)
- Never trust client-supplied roles, user IDs, or permission flags.
- Roles live in PostgreSQL (`LEARNER`, `VERIFIED_EXPERT`, `EDITOR`, `MODERATOR`, `ADMIN`; `SPONSOR` reserved for later).
- Every protected service method explicitly asserts the caller's role or resource ownership via `src/shared/authorization`.
- Guest endpoints (e.g., limited 3-card feed preview) are explicitly marked public and strictly rate/limit-enforced on the server.

---

## 5. Error Handling

- Domain and application code throws typed `AppError` subclasses (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitError`).
- The HTTP layer catches errors centrally and converts them into safe HTTP status codes and JSON envelopes.
- Stack traces, Prisma error internals, SQL fragments, and third-party secrets are **never** returned to clients. They are logged server-side with structured context and a request correlation ID.

---

## 6. Database Transactions & Consistency

- Use `prisma.$transaction(async (tx) => { ... })` whenever a use case modifies multiple tables that must stay consistent — for example:
  - Recording a quiz completion + awarding XP + updating user level/streak.
  - Creating a `User` + `AuthIdentity` + initial `UserProfile` during onboarding.
  - Transitioning a content item's status + writing an `AuditLog` entry.
- Keep transactions short; never perform external network calls (e.g., LLM APIs or Firebase calls) inside an open database transaction.

---

## 7. Future Extraction Path

Because `src/modules/**`, `src/infrastructure/**`, and `src/shared/**` have **zero** dependency on `next/server` (`NextRequest`, `NextResponse`, `cookies()`, `headers()`):

1. Create `apps/api` (standalone Node.js HTTP server).
2. Move `src/modules`, `src/infrastructure`, `src/shared`, and `prisma/` into `apps/api` (or a shared server package).
3. Replace the thin `src/app/api/v1/**/route.ts` adapters with Fastify/Express route adapters calling the exact same application services.
4. Point `apps/mobile` and `apps/web` API base URLs to the new host. No contract or mobile client rewrite required.
