# ADR 0004: Use Expo (Managed Workflow with CNG) for React Native Mobile App

- **Status:** Accepted (founder confirmed React Native over Flutter on 2026-12-08)
- **Date:** 2026-12-07

## Context

The approved mobile stack is React Native with TypeScript, Android-first, and ready for a future iOS release. React Native apps can be bootstrapped either with the React Native Community CLI (bare native `android/` and `ios/` directories committed from day one) or with **Expo** (Continuous Native Generation / Prebuild, with full access to native modules via Expo config plugins and dev builds).

## Decision

We will bootstrap `apps/mobile` using **Expo (TypeScript)** rather than bare React Native CLI.

## Consequences

### Positive
- Significantly faster local setup and developer onboarding (no immediate Android Studio / Xcode native build breakage just to run the app).
- First-class monorepo resolution in modern Expo Metro configuration.
- Clean support for native Firebase Auth SDK (`@react-native-firebase/*` via Expo Dev Client / Prebuild) or JS Firebase Auth, secure storage (`expo-secure-store`), push notifications, and offline storage when needed.
- Smooth path to Phase 2 iOS release via EAS Build or local prebuild without manually maintaining Xcode project files from day one.

### Negative / Trade-offs
- Native SDKs such as `@react-native-firebase/auth` (recommended for seamless Android Phone OTP auto-retrieval) require an Expo Development Build (`expo prebuild` / EAS) rather than Expo Go.
- Must monitor bundle/APK size carefully to stay under the **40 MB** NFR target (enable ProGuard/R8 and ABI splits for Android release builds).

## Alternatives Considered

1. **Bare React Native CLI:** Rejected for initial bootstrap because it adds immediate native Gradle/Xcode maintenance overhead before MVP UI development begins, while Expo Prebuild provides identical native escape hatches whenever required.
