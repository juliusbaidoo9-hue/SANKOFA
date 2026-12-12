/**
 * Pulls finished Legend Story videos from the Notion "Video Queue" into the CMS
 * AI drafts inbox. The n8n video pipeline marks each finished video
 * "CMS status = Waiting"; this script posts those rows to the running CMS and
 * marks them Imported (or Failed, with the reason in "CMS note").
 *
 *   pnpm --filter @sankofa/web content:import-legend-stories            # import
 *   pnpm --filter @sankofa/web content:import-legend-stories -- --dry-run
 *
 * Needs NOTION_TOKEN, NOTION_VIDEO_QUEUE_ID, CONTENT_PIPELINE_SECRET and the CMS
 * running at SANKOFA_CMS_URL (default http://localhost:3000). Safe to re-run:
 * the CMS returns the existing card for a row it has already seen.
 */
import {
  buildLegendStoryDraft,
  type LegendStoryRow,
} from "../src/modules/legend-stories/legend-story.domain.ts";

const NOTION_API = "https://api.notion.com/v1";
const NOTION_VERSION = "2025-09-03";

interface NotionText {
  plain_text: string;
}
interface NotionPage {
  id: string;
  properties: Record<
    string,
    {
      type: string;
      title?: NotionText[];
      rich_text?: NotionText[];
      url?: string | null;
      checkbox?: boolean;
    }
  >;
}

function env(name: string, fallback?: string): string {
  const value = process.env[name]?.trim() || fallback;
  if (!value) throw new Error(`Set ${name} (see docs/engineering/environments.md).`);
  return value;
}

async function notion<T>(path: string, method: "POST" | "PATCH", body: unknown): Promise<T> {
  const res = await fetch(`${NOTION_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env("NOTION_TOKEN")}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok)
    throw new Error(
      `Notion ${method} ${path} failed (${res.status}): ${(await res.text()).slice(0, 300)}`,
    );
  return (await res.json()) as T;
}

function text(page: NotionPage, name: string): string {
  const prop = page.properties[name];
  return (prop?.title ?? prop?.rich_text ?? []).map((t) => t.plain_text).join("");
}

function toRow(page: NotionPage): LegendStoryRow {
  return {
    pageId: page.id,
    title: text(page, "Title"),
    legend: text(page, "Legend"),
    script: text(page, "Script"),
    cardText: text(page, "Card text"),
    cardHook: text(page, "Card hook"),
    videoUrl: page.properties["Video URL"]?.url ?? "",
    imageCredits: text(page, "Image credits"),
    livingPerson: page.properties["Living person"]?.checkbox === true,
  };
}

async function waitingPages(): Promise<NotionPage[]> {
  const pages: NotionPage[] = [];
  let cursor: string | undefined;
  do {
    const res = await notion<{
      results: NotionPage[];
      has_more: boolean;
      next_cursor: string | null;
    }>(`/data_sources/${env("NOTION_VIDEO_QUEUE_ID")}/query`, "POST", {
      filter: {
        and: [
          { property: "Status", select: { equals: "Done" } },
          { property: "CMS status", select: { equals: "Waiting" } },
        ],
      },
      start_cursor: cursor,
      page_size: 50,
    });
    pages.push(...res.results);
    cursor = res.has_more && res.next_cursor ? res.next_cursor : undefined;
  } while (cursor);
  return pages;
}

async function mark(pageId: string, status: "Imported" | "Failed", note: string) {
  await notion(`/pages/${pageId}`, "PATCH", {
    properties: {
      "CMS status": { select: { name: status } },
      "CMS note": { rich_text: [{ type: "text", text: { content: note.slice(0, 1900) } }] },
    },
  });
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const cmsUrl = env("SANKOFA_CMS_URL", "http://localhost:3000").replace(/\/$/, "");
  const secret = dryRun ? "" : env("CONTENT_PIPELINE_SECRET");
  const pages = await waitingPages();
  console.log(
    `${pages.length} finished ${pages.length === 1 ? "story is" : "stories are"} waiting.`,
  );

  let failed = 0;
  for (const page of pages) {
    const row = toRow(page);
    const label = `${row.title || page.id} (${row.legend || "no legend"})`;
    try {
      const draft = buildLegendStoryDraft(row);
      if (dryRun) {
        console.log(`- ${label}: would import, ${draft.body.text.length} characters`);
        continue;
      }
      const res = await fetch(`${cmsUrl}/api/v1/internal/ai-drafts`, {
        method: "POST",
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const payload = (await res.json().catch(() => null)) as {
        data?: { id: string; duplicate: boolean };
        error?: { message?: string };
      } | null;
      if (!res.ok || !payload?.data) {
        throw new Error(`CMS said ${res.status}: ${payload?.error?.message ?? "no details"}`);
      }
      const when = new Date().toISOString().slice(0, 10);
      const note = payload.data.duplicate
        ? `Already in the CMS (card ${payload.data.id}), checked ${when}`
        : `Imported as an AI draft (card ${payload.data.id}) on ${when}${row.livingPerson ? "; needs a fact check" : ""}`;
      await mark(page.id, "Imported", note);
      console.log(`- ${label}: ${payload.data.duplicate ? "already in the CMS" : "imported"}`);
    } catch (error) {
      failed += 1;
      const reason = error instanceof Error ? error.message : String(error);
      console.error(`- ${label}: FAILED, ${reason}`);
      if (!dryRun) await mark(page.id, "Failed", reason).catch(() => undefined);
    }
  }
  if (failed) process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
