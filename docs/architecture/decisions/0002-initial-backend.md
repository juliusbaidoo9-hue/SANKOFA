# ADR 0002: Next.js App Router as the Initial Modular Backend Host

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Sankofa needs a REST API (`/api/v1`) for its mobile app and an internal Admin CMS web application. The original proposal suggested Supabase BaaS or Firebase, moving heavy jobs to a custom Node.js or Python service as scale grows. Deploying and maintaining a separate API server, web server, and serverless functions during MVP adds operational complexity without immediate benefit.

## Decision

We will host the initial `/api/v1` REST API inside **`apps/web` using Next.js App Router Route Handlers**, packaged via Docker and deployed on Coolify.

To prevent lock-in to Next.js:
- Route handlers must remain thin HTTP adapters only.
- All business logic, domain rules, and data access live in framework-agnostic modules (`src/modules`, `src/infrastructure`, `src/shared`).
- We will **not** use Supabase Edge Functions or introduce premature microservices, Redis, or separate background workers unless an actual MVP requirement proves them necessary.

## Consequences

### Positive
- Single deployable Docker container for Admin CMS + REST API during MVP.
- Shared TypeScript tooling and direct integration with Prisma and `@sankofa/contracts`.
- Clear, low-risk extraction path into a dedicated Node.js backend (`apps/api`) when Phase 2/3 scale (AI Coach, Live Quiz Battles, high-throughput media pipelines) requires independent scaling.

### Negative / Trade-offs
- Long-running background jobs are not ideal inside HTTP request lifecycles; scheduled AI pipeline runs must be kept bounded or moved to a worker process when workload grows.
- Team must enforce strict layering discipline so `next/server` primitives do not leak into `src/modules/**`.

## Alternatives Considered

1. **Dedicated Node.js backend (`apps/api`) from day one:** Rejected to avoid extra deployment/DevOps overhead before product-market fit.
2. **Supabase Edge Functions / PostgREST directly from mobile:** Rejected to keep domain logic, RBAC, and validation in one cohesive, testable TypeScript backend with full Prisma control.
