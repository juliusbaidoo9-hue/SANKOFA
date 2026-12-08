# `@sankofa/contracts`

Shared `/api/v1` API request/response contracts, Zod validation schemas, and core domain enums shared between `apps/web` and `apps/mobile`.

## Boundary Rules

- **Allowed dependencies:** Pure, runtime-agnostic TypeScript + `zod`.
- **Forbidden dependencies:** React, React Native, Next.js, Prisma, Firebase Admin, or Node-only built-ins.

Every new `/api/v1` endpoint should define its request and response schemas here first so backend handlers and mobile clients share a single source of truth.
