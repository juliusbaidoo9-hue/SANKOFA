# Sankofa — Mobile Architecture

## 1. Platform Strategy

- **Platform Strategy:** React Native with **Expo (TypeScript)** — see [ADR 0004](./decisions/0004-expo-react-native.md).
- **Primary Target:** **Android-first** (Phase 1 MVP), optimised for mid-range Android devices and 3G/intermittent networks common across Ghana and broader Africa.
- **Core Interaction Model (Unified Vertical Swipe):** The app is centred around a full-screen, Reels/TikTok-style vertical-swipe stream (`snap-to-page` / paging vertical feed). Video stories and interactive business learning units (quizzes, dilemmas, Skill Bites, Daily Pulse) share the same lightweight, single-focus swipe gesture and chrome—no crowded multi-widget screens and no jarring jump into a separate-feeling app mode.
- **iOS Readiness:** Architecture, navigation, styling, safe-area handling, and authentication abstractions are kept cross-platform from day one so Phase 2 iOS release requires minimal platform-specific work.

---

## 2. Folder & Feature Organisation

Inside `apps/mobile/src/`:

```
src/
├── app/                # Root providers, navigation container, bootstrap logic
├── config/             # Environment config (EXPO_PUBLIC_*), constants
├── features/           # Feature-oriented vertical slices (added per phase)
│   └── launch/         # Bootstrap launch/health placeholder screen
├── services/           # API client, Firebase client auth wrapper, offline storage
│   └── api/            # Typed fetch wrapper validating against @sankofa/contracts
├── theme/              # Design tokens (Navy, Coral, Mint, Off-white, typography, spacing)
└── components/         # Reusable, low-noise editorial UI primitives
```

### Boundary Rules
- `apps/mobile` may import **only** from `@sankofa/contracts` (and its own `src/`).
- `apps/mobile` must **never** import `prisma`, `@prisma/client`, `firebase-admin`, or any module from `apps/web`.
- Feature modules own their screens, hooks, and view models, communicating with the backend exclusively through `src/services/api`.

---

## 3. API Communication

- All server communication goes through a central HTTP client (`src/services/api/client.ts`) targeting `EXPO_PUBLIC_API_BASE_URL` (e.g., `https://api.sankofa.../api/v1` or local dev server).
- The client:
  - Attaches the current Firebase ID token (`Authorization: Bearer <token>`) when signed in.
  - Parses and validates responses with `@sankofa/contracts` Zod schemas where appropriate.
  - Applies sensible request timeouts and structured error mapping so UI states remain calm and clear on poor networks.
  - Handles HTTP `401` by refreshing the Firebase ID token once before prompting re-authentication.

---

## 4. Authentication

- Client-side authentication uses Firebase Auth (Phone OTP with `+233` default, Google, Apple, and Email).
- On sign-in, the mobile app sends the Firebase ID token to `/api/v1` to bootstrap or fetch the user's Sankofa profile.
- Sensitive tokens are stored using platform secure storage (Keychain on iOS, Keystore on Android) rather than plain unencrypted storage.

---

## 5. Offline & Low-Data Engineering

Directly supporting Section 18 NFRs (*< 2s feed load on 3G*, *< 40 MB app size*, *offline saved cards*):

- **Data-saver mode:** Respect user data-saver preferences (defer heavy media, load lower-resolution WebP thumbnails, disable video autoplay).
- **Local caching:** Cache recent feed pages and saved cards locally (e.g., AsyncStorage / SQLite as features grow) so saved cards are readable offline.
- **Pagination:** Strict 10-card pagination per page; avoid over-fetching large nested payloads.
- **Bundle discipline:** Keep dependencies lean and audit APK/AAB size regularly to remain well under the **40 MB** target.
- **Media:** Prefer WebP images and adaptive low-data video renditions (< 1 MB per 15s at lowest rendition when Series launches in Phase 2).

---

## 6. Testing Strategy

- **Unit tests:** Pure view-model helpers, formatting, and contract parsing.
- **Component tests:** Critical flows (onboarding validation, quiz interaction, offline fallback states) using React Native Testing Library as features are built.
- **Type safety:** `tsc --noEmit` with strict TypeScript in CI and local checks.
- **Device testing:** Verify on physical mid-range Android devices and throttled 3G network profiles before any release.

---

## 7. Future iOS Support

- Always wrap screens in `SafeAreaProvider` / `SafeAreaView`.
- Avoid Android-only native APIs without platform guards (`Platform.select`).
- Include Apple Sign-In in the Firebase Auth abstraction so iOS App Store guidelines (which require Apple Sign-In whenever third-party social login is offered) are met smoothly in Phase 2.
