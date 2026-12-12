/**
 * Runs the daily AI content pipeline once by calling the CMS, then exits.
 * Meant for a scheduler (a Railway cron service, see ADR 0009):
 *
 *   node apps/web/scripts/run-content-pipeline.ts            # draft up to 5 cards
 *   node apps/web/scripts/run-content-pipeline.ts --dry-run  # report only, save nothing
 *
 * Needs SANKOFA_CMS_URL (the deployed CMS, default http://localhost:3000) and
 * CONTENT_PIPELINE_SECRET. Optional: CONTENT_PIPELINE_MAX_DRAFTS (default 5).
 * Exits non-zero when the run fails, so the scheduler shows a failed run.
 */
export {};

function env(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) {
    console.error(`Set ${name}.`);
    process.exit(1);
  }
  return value;
}

const base = env("SANKOFA_CMS_URL", "http://localhost:3000").replace(/\/$/, "");
const secret = env("CONTENT_PIPELINE_SECRET");
const maxDrafts = Number(process.env.CONTENT_PIPELINE_MAX_DRAFTS ?? 5);
const dryRun = process.argv.includes("--dry-run");

const res = await fetch(`${base}/api/v1/internal/pipeline/run`, {
  method: "POST",
  headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    dryRun,
    ...(Number.isInteger(maxDrafts) && maxDrafts > 0 ? { maxDrafts } : {}),
  }),
  signal: AbortSignal.timeout(10 * 60_000),
});
const body = (await res.json().catch(() => null)) as {
  data?: {
    model: string;
    sources: { id: string; fetched: number; error: string | null }[];
    gathered: number;
    drafted: { title: string; sourceUrl: string }[];
    skipped: unknown[];
  };
  error?: { message?: string };
} | null;

if (!res.ok || !body?.data) {
  console.error(
    `Pipeline run failed (HTTP ${res.status}): ${body?.error?.message ?? "no details"}`,
  );
  process.exit(1);
}
const r = body.data;
console.log(
  `${dryRun ? "Dry run" : "Run"} with ${r.model}: gathered ${r.gathered}, drafted ${r.drafted.length}, skipped ${r.skipped.length}.`,
);
for (const s of r.sources)
  console.log(`  source ${s.id}: ${s.error ? `FAILED ${s.error}` : `${s.fetched} items`}`);
for (const d of r.drafted) console.log(`  drafted "${d.title}" from ${d.sourceUrl}`);
if (r.sources.length > 0 && r.sources.every((s) => s.error)) process.exit(1);
