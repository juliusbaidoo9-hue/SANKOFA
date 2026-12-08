# Sankofa

> **"An MBA in your pocket. Scroll smarter, build your business."**

Sankofa is a social-media-style business learning platform focused initially on Ghanaian and African SME owners and entrepreneurs.

---

## Repository Structure

```
sankofa/
├── AGENTS.md                        # Root engineering & AI agent instructions
├── README.md                        # Project overview & quickstart
├── package.json                     # Workspace scripts & shared dev tooling
├── pnpm-workspace.yaml              # pnpm workspace definition
├── .env.example                     # Environment variable template (placeholders only)
├── .editorconfig                    # Cross-editor formatting rules
├── .gitignore
│
├── apps/
│   ├── web/                         # Next.js App Router: Admin CMS, /api/v1 backend, Prisma
│   └── mobile/                      # React Native (Expo, TS): Android-first mobile app
│
├── packages/
│   ├── contracts/                   # Shared Zod schemas & /api/v1 API contracts
│   └── config/                      # Shared TypeScript & tooling presets
│
└── docs/
    ├── product/                     # Product brief, MVP scope, roadmap
    ├── architecture/                # System, backend, mobile architecture & ADRs
    ├── engineering/                 # Coding standards, security, environments
    └── ai/                          # 7-stage AI + human editorial content pipeline
```

---

## Prerequisites

- **Node.js** 20+ (tested on Node 24)
- **pnpm** 10+ (tested on pnpm 11)
- **PostgreSQL** (local Docker container or Supabase PostgreSQL project) for database workflows
- **Android Studio / Expo Go** (for running `apps/mobile` on Android)

---

## Quickstart

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` into your local environment files (never commit them):

```bash
cp .env.example apps/web/.env.local
cp .env.example apps/mobile/.env
```

Fill in the relevant variables for each app. See [docs/engineering/environments.md](./docs/engineering/environments.md) for local and Supabase PostgreSQL setup instructions.

### 3. Generate Prisma client

```bash
pnpm --filter @sankofa/web prisma:generate
```

### 4. Run applications locally

```bash
# Run Next.js web app + /api/v1 backend (http://localhost:3000)
pnpm dev:web

# Run React Native (Expo) mobile app
pnpm dev:mobile
```

---

## Workspace Commands

| Command | Description |
| :--- | :--- |
| `pnpm dev:web` | Start `apps/web` (Next.js Admin & `/api/v1` API) |
| `pnpm dev:mobile` | Start `apps/mobile` (Expo Metro bundler) |
| `pnpm typecheck` | Type-check all packages and apps |
| `pnpm lint` | Lint all packages and apps |
| `pnpm test` | Run unit tests across the workspace |
| `pnpm build` | Build shared contracts and `apps/web` |
| `pnpm format:check` | Check formatting with Prettier |

---

## Documentation Index

- **Product:** [Product Brief](./docs/product/product-brief.md) · [MVP Scope](./docs/product/mvp-scope.md) · [Roadmap](./docs/product/roadmap.md)
- **AI & Editorial:** [Content Pipeline](./docs/ai/content-pipeline.md)
- **Architecture:** [System Architecture](./docs/architecture/system-architecture.md) · [Backend Architecture](./docs/architecture/backend-architecture.md) · [Mobile Architecture](./docs/architecture/mobile-architecture.md) · [ADRs](./docs/architecture/decisions/)
- **Engineering:** [Coding Standards](./docs/engineering/coding-standards.md) · [Security](./docs/engineering/security.md) · [Environments](./docs/engineering/environments.md)
