# `@sankofa/mobile`

Sankofa's **React Native (Expo, TypeScript)** mobile application.

- **Target:** Android-first (Phase 1 MVP), structured cleanly for Phase 2 iOS release.
- **Contracts:** Consumes shared `/api/v1` Zod schemas and types from `@sankofa/contracts`.
- **Architecture:** See [docs/architecture/mobile-architecture.md](../../docs/architecture/mobile-architecture.md) and [ADR 0004](../../docs/architecture/decisions/0004-expo-react-native.md).

## Local Development

1. Copy the mobile section of root `.env.example` into `apps/mobile/.env`.
   - When using an Android Emulator against a local `apps/web` server on port 3000, set:
     ```
     EXPO_PUBLIC_API_BASE_URL=http://10.0.2.2:3000/api/v1
     ```
2. Start the Expo dev server from the repository root:
   ```bash
   pnpm dev:mobile
   ```
3. Press `a` to launch on an Android emulator or scan the QR code with Expo Go.

## Scripts

- `pnpm --filter @sankofa/mobile start` — Start Expo Metro server
- `pnpm --filter @sankofa/mobile android` — Launch Android target
- `pnpm --filter @sankofa/mobile typecheck` — Strict TypeScript check
- `pnpm --filter @sankofa/mobile lint` — ESLint check
- `pnpm --filter @sankofa/mobile test` — Run unit tests (Vitest)
