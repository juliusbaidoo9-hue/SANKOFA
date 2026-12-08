# Sankofa Mobile — Application Agent Instructions (`apps/mobile`)

> **Extends:** Root [`AGENTS.md`](../../AGENTS.md). Read the root instructions and `docs/architecture/mobile-architecture.md` before making changes here.

---

## 1. Scope of `apps/mobile`

`apps/mobile` is a **React Native (Expo) + TypeScript** mobile application targeting **Android first** (Phase 1 MVP) while remaining cleanly structured for **iOS** (Phase 2).

---

## 2. Strict Boundary Rules

- **Allowed workspace imports:** `@sankofa/contracts` only (for shared API DTOs, enums, and Zod validation schemas).
- **Strictly forbidden:**
  - Never import `prisma`, `@prisma/client`, `firebase-admin`, or any file from `apps/web`.
  - Never embed database credentials, private keys, or non-public secrets in the mobile app.
  - Only `EXPO_PUBLIC_*` environment variables may be read at runtime, and they must be treated as public.

---

## 3. Architecture & Code Organisation

- Place screens and feature logic under `src/features/<feature>/`.
- **Unified Vertical-Swipe UX:** Keep both video content and interactive business/learning units inside the same seamless, full-screen Reels/TikTok-style vertical swipe flow. Avoid crowded layouts, dense multi-card dashboards, or jarring mode switches that make interactive flows feel like a separate app.
- Route all backend HTTP requests through `src/services/api/` targeting `/api/v1` endpoints.
- Keep design tokens centralised in `src/theme/` (Brand Guide v1.3: Navy `#0B1F3A`, Coral `#FF6F61`, Mint `#3EB489`, Cream `#F4F1EA`, White; Poppins / Inter / ADLaM Display via `src/theme/fonts.ts`; 8pt grid).
- Always use `SafeAreaProvider` / `SafeAreaView` and cross-platform layout patterns so future iOS builds work cleanly.

---

## 4. Low-Data, Offline & Performance Discipline

- **3G-first mindset:** Feed must target < 2s load on 3G; paginate strictly (10 cards/page); avoid bloated payloads.
- **Bundle size:** Keep dependencies minimal to stay under the **40 MB** Android app size budget. Audit every new native or JS dependency before adding it.
- **Offline readiness:** Saved cards (and Phase 2 downloaded episodes) must be accessible offline. Handle offline/timeout states calmly without crashing.
- **Accessibility:** Minimum 4.5:1 colour contrast, 44x44 minimum tap targets, scalable text, and captions enabled by default on video.

---

## 5. Verification Before Completing Work

Run from repository root:
- `pnpm --filter @sankofa/mobile typecheck`
- `pnpm --filter @sankofa/mobile lint`
- `pnpm --filter @sankofa/mobile test`
