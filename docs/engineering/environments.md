# Sankofa — Environments & Database Configuration

## 1. Environment Strategy

| Environment    | Purpose                                                | Hosting                        | Database                                                       |
| :------------- | :----------------------------------------------------- | :----------------------------- | :------------------------------------------------------------- |
| **Local**      | Day-to-day development                                 | Developer machine (`pnpm dev`) | Local PostgreSQL (Docker) or dedicated dev Supabase project    |
| **Staging**    | Pre-release QA, migration dry-runs, mobile beta builds | Coolify (Docker)               | Dedicated Staging Supabase PostgreSQL project                  |
| **Production** | Live learners & editors                                | Coolify (Docker)               | Production Supabase PostgreSQL project (daily backups enabled) |

Never share a database or Firebase project between Staging and Production.

---

## 2. Database Connections (Supabase PostgreSQL + Prisma)

Prisma requires two connection strings when connecting to Supabase-hosted PostgreSQL:

1. **`DATABASE_URL` (Pooled / Transaction Mode — Port 6543):**
   Used by the running Next.js application (`PrismaClient`) for runtime queries. Includes `?pgbouncer=true&connection_limit=1` (or Supabase's recommended Supavisor transaction-pooler parameters).
   ```
   postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
   ```
2. **`DIRECT_URL` (Direct / Session Mode — Port 5432):**
   Used exclusively by Prisma CLI (`prisma migrate dev`, `prisma migrate deploy`) because DDL migrations require a direct session connection rather than transaction pooling.
   ```
   postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres
   ```

### Local Development Database Options

- **Option A (Recommended for offline/fast dev):** Run local PostgreSQL via Docker:
  ```bash
  docker run --name sankofa-postgres -e POSTGRES_USER=sankofa -e POSTGRES_PASSWORD=sankofa -e POSTGRES_DB=sankofa_dev -p 5432:5432 -d postgres:16-alpine
  ```
  Set both `DATABASE_URL` and `DIRECT_URL` in `apps/web/.env.local` (or root `.env`) to:
  ```
  postgresql://sankofa:sankofa@localhost:5432/sankofa_dev?schema=public
  ```
- **Option B (Remote Dev Supabase):** Create a dedicated development project in Supabase and paste its pooled (`DATABASE_URL`) and direct (`DIRECT_URL`) URLs into your local `.env` file (never commit it).

---

## 3. Environment Variables Reference

Copy `.env.example` from the repository root and configure the required values for each app:

### Server-Only (`apps/web`)

| Variable                      | Required                | Description                                                                                                                                |
| :---------------------------- | :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                    | Yes                     | `development`, `test`, or `production`                                                                                                     |
| `DATABASE_URL`                | Yes                     | Pooled PostgreSQL connection string for Prisma runtime                                                                                     |
| `DIRECT_URL`                  | Yes                     | Direct PostgreSQL connection string for Prisma migrations                                                                                  |
| `FIREBASE_PROJECT_ID`         | Yes (for auth)          | Firebase project ID used by Firebase Admin SDK                                                                                             |
| `FIREBASE_CLIENT_EMAIL`       | Yes (for auth)          | Service account client email for Firebase Admin SDK                                                                                        |
| `FIREBASE_PRIVATE_KEY`        | Yes (for auth)          | Service account private key (preserve `\n` escapes in env vars)                                                                            |
| `APP_BASE_URL`                | Yes                     | Public base URL of `apps/web` (e.g. `http://localhost:3000`)                                                                               |
| `MEDIA_STORAGE`               | Yes in production       | `supabase` (staging/production) or `local` (development default)                                                                           |
| `SUPABASE_URL`                | With `supabase` storage | Supabase project URL, e.g. `https://<ref>.supabase.co`                                                                                     |
| `SUPABASE_SERVICE_ROLE_KEY`   | With `supabase` storage | Service role key used only by the server to upload and delete photos                                                                       |
| `MEDIA_BUCKET`                | No                      | Public-read Supabase Storage bucket for card photos (default `media`)                                                                      |
| `MEDIA_LOCAL_DIR`             | No                      | Folder for `local` storage (default `apps/web/.media`, git-ignored)                                                                        |
| `CONTENT_PIPELINE_SECRET`     | For AI drafts           | Shared secret the AI content pipeline sends to `POST /api/v1/internal/ai-drafts` and `POST /api/v1/internal/pipeline/run`                  |
| `CONTENT_PIPELINE_SOURCES`    | For pipeline runs       | Comma-separated source ids: `rss` (approved publishers' business feeds) or `stub`. Empty: `rss` in production, `stub` elsewhere (ADR 0009) |
| `CONTENT_PIPELINE_DRAFTER`    | For pipeline runs       | `claude` or `stub`. Empty: `claude` when `ANTHROPIC_API_KEY` is set, else `stub`. Stubs are refused in production                          |
| `CONTENT_PIPELINE_RSS_FEEDS`  | Optional                | `Publisher\|https://feed, …` replacing the default feeds (MyJoyOnline, Citi Newsroom, B&FT business feeds)                                 |
| `ANTHROPIC_API_KEY`           | Production pipeline     | Anthropic API key for the Claude drafter. Server-only secret                                                                               |
| `CONTENT_PIPELINE_MODEL`      | Optional                | Claude model id. Default `claude-opus-5-5`                                                                                                 |
| `SANKOFA_CMS_URL`             | Scheduler service only  | Deployed CMS URL the cron script calls (`content:run-pipeline`)                                                                            |
| `CONTENT_PIPELINE_MAX_DRAFTS` | Scheduler service only  | Cards per run, 1–10 (default 5)                                                                                                            |
| `NOTION_TOKEN`                | Legend Story importer   | Notion internal integration secret with access to the Video Queue database (script only, never the app)                                    |
| `NOTION_VIDEO_QUEUE_ID`       | Legend Story importer   | Notion data source id of the Video Queue                                                                                                   |
| `SANKOFA_CMS_URL`             | No                      | CMS the importer posts to (default `http://localhost:3000`)                                                                                |
| `DEV_AUTH_ENABLED`            | Local only              | `true` lets `Bearer dev:<email>` sign in without Firebase. Refused when `NODE_ENV=production`; never set it on staging or production       |

### Public Web (`apps/web` — safe for browser)

| Variable                           | Required        | Description                                                                              |
| :--------------------------------- | :-------------- | :--------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_FIREBASE_API_KEY`     | For Admin Login | Firebase Web SDK API key                                                                 |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | For Admin Login | Firebase Auth domain                                                                     |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID`  | For Admin Login | Firebase project ID                                                                      |
| `NEXT_PUBLIC_DEV_AUTH_ENABLED`     | Local only      | `true` shows the email-only developer sign-in on `/admin` (pair with `DEV_AUTH_ENABLED`) |

### Mobile (`apps/mobile` — safe for client bundle)

| Variable                           | Required        | Description                                                                                 |
| :--------------------------------- | :-------------- | :------------------------------------------------------------------------------------------ |
| `EXPO_PUBLIC_API_BASE_URL`         | Yes             | Base URL of the `/api/v1` backend (e.g. `http://10.0.2.2:3000/api/v1` for Android emulator) |
| `EXPO_PUBLIC_FIREBASE_API_KEY`     | For Mobile Auth | Firebase client API key                                                                     |
| `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN` | For Mobile Auth | Firebase Auth domain                                                                        |
| `EXPO_PUBLIC_FIREBASE_PROJECT_ID`  | For Mobile Auth | Firebase project ID                                                                         |
| `EXPO_PUBLIC_FIREBASE_APP_ID`      | For Mobile Auth | Firebase app ID                                                                             |

---

## 4. Coolify & Docker Deployment Notes

- `apps/web` is configured with `output: "standalone"` in `next.config.ts` and includes a multi-stage `Dockerfile` for Coolify deployment.
- Configure all production secrets inside Coolify's environment variable manager (never bake `.env` into Docker images).
- Run `pnpm --filter @sankofa/web prisma:migrate:deploy` as a release/pre-deploy step before switching traffic to a new container.
- Point Coolify's health check at `GET /api/v1/health`.

---

## 5. Using the Admin CMS locally (before Firebase is set up)

1. Set `DEV_AUTH_ENABLED=true` and `NEXT_PUBLIC_DEV_AUTH_ENABLED=true` in `apps/web/.env.local`.
2. `pnpm --filter @sankofa/web dev`, open `http://localhost:3000/admin` and sign in with any email.
3. Give that email a CMS role: `pnpm --filter @sankofa/web admin:grant-role -- you@example.com ADMIN`.
   After that, admins can give roles to others on the CMS **Team** page.
4. Reload. To try the AI drafts inbox, set `CONTENT_PIPELINE_SECRET` and post a draft to
   `/api/v1/internal/ai-drafts` (request shape: `AiDraftInputSchema` in `@sankofa/contracts`).
   Or run the whole pipeline with test parts: set `CONTENT_PIPELINE_SOURCES=stub` and
   `CONTENT_PIPELINE_DRAFTER=stub`, then
   `curl -X POST localhost:3000/api/v1/internal/pipeline/run -H "Authorization: Bearer $CONTENT_PIPELINE_SECRET" -d '{"maxDrafts":3}'`.
   "[Test]" drafts appear in the AI drafts inbox. Add `"dryRun":true` to see the report without saving.
   For real drafts, set `CONTENT_PIPELINE_SOURCES=rss` and `ANTHROPIC_API_KEY` (the drafter then
   defaults to `claude`), or run `pnpm --filter @sankofa/web content:run-pipeline -- --dry-run`.
5. To load finished Legend Story videos from the n8n pipeline, set `NOTION_TOKEN` and
   `NOTION_VIDEO_QUEUE_ID`, keep the CMS running, then run
   `pnpm --filter @sankofa/web content:import-legend-stories` (add `-- --dry-run` to preview).
   See ADR 0008.
