# `@sankofa/config`

Shared tooling configuration presets consumed across the Sankofa monorepo (`apps/web`, `apps/mobile`, `packages/contracts`).

## Contents

- `tsconfig.base.json` — Strict TypeScript compiler defaults (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`).
- `prettier.json` — Shared formatting defaults.

Keep this package strictly limited to tooling configuration—never place runtime application code here.
