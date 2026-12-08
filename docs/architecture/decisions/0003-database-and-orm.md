# ADR 0003: Supabase-Hosted PostgreSQL with Prisma ORM

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Sankofa's data model is deeply relational: users, authentication identities, worlds, business profiles, content items, frameworks, quizzes, user progress, XP/streak ledgers, editorial statuses, and audit logs. We need a reliable managed PostgreSQL database with daily backups and a type-safe, migration-disciplined ORM owned by the backend.

## Decision

- **Database:** Supabase-hosted **PostgreSQL** as the sole source of truth for application data.
- **ORM:** **Prisma ORM**, installed and owned exclusively inside `apps/web` (`apps/web/prisma/schema.prisma`).
- **Connection strategy:** Use Supabase's pooled connection (`DATABASE_URL`) for application queries and direct connection (`DIRECT_URL`) for Prisma schema migrations.
- **Identity separation:** Keep Firebase Authentication identity (`AuthIdentity` with unique `firebaseUid`) separated from application profile data (`User` / `UserProfile`), so Sankofa owns all roles, profile fields, and domain relationships in PostgreSQL.

## Consequences

### Positive
- Strong relational integrity, transactions, and PostgreSQL full-text search (matching Section 18 of the spec for MVP search).
- Versioned, reviewable SQL migrations via Prisma Migrate.
- Managed backups and straightforward PostgreSQL portability (no proprietary Supabase-only runtime coupling).

### Negative / Trade-offs
- Supabase's built-in Auth, PostgREST client SDK, and Edge Functions are intentionally bypassed for core application data; engineers must not accidentally introduce Supabase JS client queries into the backend or mobile app.
- Connection pooling requires care in serverless/container environments (mitigated by singleton Prisma client and Supabase PgBouncer/Supavisor pooler).

## Alternatives Considered

1. **Firestore (NoSQL):** Rejected due to relational complexity (tracks, units, quizzes, progress, editorial workflows, analytics queries) and transactional needs.
2. **Drizzle ORM:** Viable alternative, but Prisma was selected as the approved standard for schema readability, migration ergonomics, and team familiarity.
