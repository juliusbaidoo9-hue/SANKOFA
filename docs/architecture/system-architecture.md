# Sankofa — System Architecture

## 1. High-Level Overview

Sankofa is structured as a single pnpm monorepo hosting two independent applications (`apps/web` and `apps/mobile`) and lightweight shared packages (`packages/contracts` and `packages/config`).

```
┌─────────────────────────────────────────────────────────────────────────┐
│                             CLIENT LAYER                                │
│                                                                         │
│   ┌───────────────────────────┐       ┌─────────────────────────────┐   │
│   │  Sankofa Mobile App       │       │  Sankofa Web & Admin CMS    │   │
│   │  React Native (Expo, TS)  │       │  Next.js App Router (TS)    │   │
│   │  Android-first (iOS-ready)│       │  Admin UI + Public Web      │   │
│   └─────────────┬─────────────┘       └──────────────┬──────────────┘   │
└─────────────────┼────────────────────────────────────┼──────────────────┘
                  │ HTTPS + Firebase ID Token          │ Same-origin / SSR
                  ▼                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                        INITIAL BACKEND HOST                             │
│                 apps/web (Next.js App Router /api/v1)                   │
│                                                                         │
│   HTTP Layer (Route Handlers) ─► Application Services ─► Domain Rules   │
│                                           │                             │
│                        Data Access (Prisma) & Infrastructure Adapters   │
└──────────────┬────────────────────────────┬───────────────────┬─────────┘
               │                            │                   │
               ▼                            ▼                   ▼
   ┌───────────────────────┐   ┌───────────────────────┐  ┌───────────────┐
   │  Firebase Auth        │   │ Supabase PostgreSQL   │  │ Object/Media  │
   │  (Identity & Tokens)  │   │ (Source of Truth DB)  │  │ Storage (TBD) │
   │  + FCM (Push, later)  │   │ Managed via Prisma    │  │ + Video CDN   │
   └───────────────────────┘   └───────────────────────┘  └───────────────┘
```

---

## 2. Deviations from the Original Proposal

The original specification (`Sankofa — App Product & Technical Specification.pdf`, Section 18) suggested Flutter for mobile and Supabase/Firebase BaaS for the backend. The following approved engineering decisions supersede those recommendations while preserving all product requirements. The founder re-confirmed React Native (not Flutter) on 2026-12-08, even though the founder's master document originally listed Flutter:

| Area | Original Proposal | Approved Architecture | Rationale |
| :--- | :--- | :--- | :--- |
| **Mobile** | Flutter (Dart) | **React Native + TypeScript (Expo)** | Unified TypeScript stack across mobile, web, backend, and shared Zod contracts; faster hiring and shared domain types. |
| **Backend Host** | Supabase BaaS or Firebase | **Next.js App Router (modular backend)** | Keeps MVP deployment simple (single Docker container on Coolify) while structuring business logic for clean extraction to a standalone Node.js service later. |
| **Database & ORM** | Supabase (Postgres + Auth + Storage + Realtime) | **Supabase-hosted PostgreSQL + Prisma ORM** | PostgreSQL remains the single source of truth; Prisma provides type-safe schema management and disciplined migrations. No Supabase Edge Functions. |
| **Authentication** | Phone OTP / Google / Apple / Email | **Firebase Authentication + Firebase Admin SDK** | Proven phone OTP (including Ghana `+233`) and social sign-in; server verifies ID tokens via Firebase Admin SDK while Sankofa owns all user profiles and roles in PostgreSQL. |
| **Deployment** | Unspecified | **Docker + Coolify** | Portable, self-hostable container deployment with predictable costs and clear environment management. |

---

## 3. Application & Package Boundaries

| Workspace | Responsibility | Allowed Dependencies | Forbidden Dependencies |
| :--- | :--- | :--- | :--- |
| `apps/web` | Next.js App Router web app, Admin CMS, `/api/v1` REST API, modular backend, Prisma schema & migrations | `@sankofa/contracts`, `@sankofa/config`, Next.js, Prisma, Firebase Admin, Zod | Mobile/React Native packages |
| `apps/mobile` | React Native (Expo) Android-first mobile app (iOS-ready) | `@sankofa/contracts`, `@sankofa/config`, React Native / Expo, Firebase Client Auth | Prisma, `firebase-admin`, `apps/web` internals, DB drivers |
| `packages/contracts` | Shared API request/response DTOs, Zod schemas, domain enums & constants | `zod` (pure JS/TS, runtime-agnostic) | React, React Native, Next.js, Prisma, Node-only `fs`/`crypto` |
| `packages/config` | Shared TypeScript base configs and linting/formatting presets | Tooling devDependencies only | Application runtime code |

---

## 4. Data Ownership & Source of Truth

- **Firebase Authentication** owns **authentication credentials and identity tokens** (Phone OTP, Google, Apple, Email sign-in, `firebaseUid`).
- **Supabase-hosted PostgreSQL (via Prisma)** is the **sole source of truth** for all Sankofa application data: user profiles, roles, onboarding preferences, worlds, business profiles, editorial content, quizzes, progress, XP/streaks, and audit logs.
- **No privileged database access from clients:** Neither `apps/mobile` nor browser code in `apps/web` ever connects directly to PostgreSQL or holds database credentials. All data flows through the authenticated `/api/v1` API.

---

## 5. Infrastructure & Deployment Topology

- **Containerisation:** `apps/web` builds into a production Docker image (Next.js standalone output) deployed via **Coolify**.
- **Database:** Managed PostgreSQL hosted on Supabase (pooled connection string for runtime queries; direct connection string for Prisma migrations).
- **Minimal MVP Infrastructure:** Do **not** introduce Redis, message queues, separate worker containers, Supabase Edge Functions, or microservices until actual MVP/Phase 2 traffic or job duration demonstrates a concrete bottleneck.
- **Future External Services (Phase 2+):**
  - Video streaming/transcoding: Cloudflare Stream or Mux (low-data adaptive renditions, offline downloads).
  - Push notifications: Firebase Cloud Messaging (FCM).
  - Analytics & crash reporting: PostHog or Mixpanel + Firebase Crashlytics (subject to user consent).
  - Real-time (Phase 3 Live Quiz Battles): Dedicated WebSocket / realtime layer evaluated when Phase 3 begins.
