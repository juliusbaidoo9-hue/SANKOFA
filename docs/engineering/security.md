# Sankofa — Security & Data Protection Standards

> **Compliance baseline:** Designed to meet Sankofa's non-functional requirements (Section 18 of the specification), including **Ghana's Data Protection Act**, TLS everywhere, encryption at rest, RBAC, and audit logging.

---

## 1. Authentication (Firebase Auth + Server Verification)

- **Server-side verification only:** Every protected `/api/v1` endpoint must verify the `Authorization: Bearer <idToken>` header using **Firebase Admin SDK** (`auth.verifyIdToken(token, true)` for sensitive operations).
- **Never trust client identity claims:** Never accept `userId`, `role`, or `firebaseUid` from request bodies or headers as proof of identity. Always derive the caller from the verified token and look up their `AuthIdentity` → `User` record in PostgreSQL.
- **Token lifecycle:** Mobile clients store auth state in secure platform storage (Android Keystore / iOS Keychain) and refresh tokens automatically via Firebase Auth SDK.

## 2. Server-Side Authorisation (RBAC)

- Roles are stored in PostgreSQL (`LEARNER`, `VERIFIED_EXPERT`, `EDITOR`, `MODERATOR`, `ADMIN`, and future `SPONSOR`).
- Every service operation must enforce authorisation explicitly using `src/shared/authorization`:
  - **Admin CMS mutations** require `EDITOR`, `MODERATOR`, or `ADMIN` depending on the domain.
  - **Role assignment and user management** require `ADMIN`.
  - **User-owned resources** (profile updates, saved items, progress) verify `resource.userId === actor.userId` unless the actor is an authorised `ADMIN`.
- **Fail closed:** Default to denying access when a role or permission is missing or unrecognised.

## 3. Secrets & Environment Variable Protection

- **Zero secrets in Git:** Never commit `.env`, `.env.local`, Firebase private keys, or Supabase database URLs. Only `.env.example` with empty/placeholder values is committed.
- **Strict client/server separation:**
  - `DATABASE_URL`, `DIRECT_URL`, `FIREBASE_PRIVATE_KEY`, `FIREBASE_CLIENT_EMAIL`, and LLM API keys are **server-only** (`apps/web`).
  - Never prefix server secrets with `NEXT_PUBLIC_` or `EXPO_PUBLIC_`.
  - Never import Prisma or `firebase-admin` inside `apps/mobile` or client components (`'use client'`).

## 4. Input Validation & Safe API Errors

- Validate all request bodies, query parameters, and route params at the HTTP boundary using **Zod** schemas from `@sankofa/contracts`.
- Reject unknown or malformed fields cleanly with `400 Bad Request`.
- **Safe error responses:** Return structured `{ error: { code, message } }` payloads only. Never leak stack traces, SQL errors, Prisma schema details, internal file paths, or upstream vendor error bodies to clients.

## 5. Logging & Auditability

- Use structured JSON logging on the server (timestamp, level, requestId, route, statusCode, durationMs).
- **Never log sensitive data:** Redact `Authorization` headers, Firebase ID tokens, OTP codes, passwords, phone numbers (mask if needed), and private keys.
- **Mandatory audit logs:** Record immutable audit entries (actor ID, action, target entity/ID, timestamp, metadata) for:
  - Admin and editorial actions (content approval, publishing, user bans, role changes).
  - Any restricted staff lookup linking an anonymous forum alias to a real user identity (Phase 2).

## 6. Database Migration, Backup & Deletion Discipline

- **Migrations:** All schema changes go through Prisma Migrate (`prisma migrate dev` locally, `prisma migrate deploy` in staging/production). Never run `prisma db push` or destructive resets against staging/production.
- **Backups:** Rely on Supabase PostgreSQL automated daily backups (and point-in-time recovery on production tiers). Test backup restoration onto a staging database before public launch and quarterly thereafter.
- **Account deletion (Ghana Data Protection Act):** Support user-initiated account deletion fulfilled within **30 days**, revoking Firebase sessions and anonymising/deleting personal data while preserving legal/audit obligations where required.
- **Analytics consent:** Do not emit non-essential behavioural analytics until the user has granted consent.
