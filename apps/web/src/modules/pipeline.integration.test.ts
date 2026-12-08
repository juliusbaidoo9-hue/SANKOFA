/**
 * AI content pipeline end to end against a real PostgreSQL database, using the
 * stub source and drafter. Skipped unless TEST_DATABASE_URL is set.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { StubDrafter } from "@/modules/pipeline/adapters/stub-drafter";
import { StubSource } from "@/modules/pipeline/adapters/stub-source";
import { runPipeline, type DrafterPort, type SourcePort } from "@/modules/pipeline";

const url = process.env.TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;

suite("AI content pipeline (integration)", () => {
  let db: PrismaClient;
  const now = new Date();
  const source = new StubSource(() => now);

  const cleanup = async () => {
    const cards = await db.contentCard.findMany({
      where: { sourceUrl: { contains: "/sample/" } },
      select: { id: true },
    });
    const ids = cards.map((c) => c.id);
    await db.auditLog.deleteMany({
      where: { OR: [{ entityId: { in: ids } }, { action: "pipeline.run" }] },
    });
    await db.contentCard.deleteMany({ where: { id: { in: ids } } });
  };

  beforeAll(async () => {
    db = new PrismaClient({ datasources: { db: { url } } });
    await cleanup();
  });

  afterAll(async () => {
    await cleanup();
    await db.$disconnect();
  });

  it("a dry run drafts but saves nothing", async () => {
    const report = await runPipeline(
      { sources: [source], drafter: new StubDrafter() },
      { dryRun: true, maxDrafts: 2 },
      db,
      now,
    );
    expect(report.drafted).toHaveLength(2);
    expect(report.drafted.every((d) => d.cardId === null)).toBe(true);
    expect(await db.contentCard.count({ where: { sourceUrl: { contains: "/sample/" } } })).toBe(0);
  });

  it("puts the best stories in the AI drafts inbox as drafts with facts to check", async () => {
    const report = await runPipeline(
      { sources: [source], drafter: new StubDrafter() },
      { maxDrafts: 3 },
      db,
      now,
    );
    expect(report.gathered).toBe(8);
    expect(report.drafted).toHaveLength(3);
    expect(report.drafted.map((d) => d.sourceUrl)).toEqual([
      "https://www.bog.gov.gh/sample/mpc-policy-rate",
      "https://gra.gov.gh/sample/vat-registration",
      "https://statsghana.gov.gh/sample/cpi-inflation",
    ]);
    const reasons = Object.fromEntries(report.skipped.map((s) => [s.url, s.reason]));
    expect(reasons["https://www.example-gossip.com/sample/celebrity-wedding"]).toBe(
      "UNAPPROVED_SOURCE",
    );
    expect(reasons["https://thebftonline.com/sample/old-story"]).toBe("TOO_OLD");
    expect(reasons["https://www.myjoyonline.com/sample/bog-holds-rate?utm_source=x"]).toBe(
      "DUPLICATE",
    );
    expect(reasons["https://citinewsroom.com/sample/football"]).toBe("OFF_TOPIC");

    const cards = await db.contentCard.findMany({
      where: { id: { in: report.drafted.map((d) => d.cardId!) } },
      include: { claims: true, questions: true },
    });
    expect(cards).toHaveLength(3);
    for (const c of cards) {
      expect(c).toMatchObject({
        status: "DRAFT",
        origin: "AI",
        type: "DAILY_PULSE",
        aiModel: "stub-drafter",
        aiPromptVersion: "daily-pulse@2026-12-08",
      });
      expect(c.publishedAt).toBeNull();
      expect(c.claims.length).toBeGreaterThan(0);
      expect(c.claims.every((cl) => cl.status === "UNCHECKED")).toBe(true);
      expect(c.questions).toHaveLength(1);
    }
    expect(await db.auditLog.count({ where: { action: "pipeline.run" } })).toBe(1);
  });

  it("never drafts the same story twice", async () => {
    const report = await runPipeline(
      { sources: [source], drafter: new StubDrafter() },
      { maxDrafts: 3 },
      db,
      now,
    );
    const already = report.skipped.filter((s) => s.reason === "ALREADY_DRAFTED");
    expect(already).toHaveLength(3);
    expect(report.drafted.map((d) => d.sourceUrl)).toEqual([
      "https://gse.com.gh/sample/treasury-bills",
    ]);
  });

  it("reports a broken source or bad model output without stopping the run", async () => {
    await cleanup();
    const broken: SourcePort = {
      id: "broken",
      fetchItems: async () => {
        throw new Error("Feed timed out");
      },
    };
    const sloppy: DrafterPort = { model: "sloppy", draft: async () => ({ title: "Only a title" }) };
    const report = await runPipeline(
      { sources: [broken, source], drafter: sloppy },
      { maxDrafts: 2 },
      db,
      now,
    );
    expect(report.sources).toEqual([
      { id: "broken", fetched: 0, error: "Feed timed out" },
      { id: "stub-news", fetched: 8, error: null },
    ]);
    expect(report.drafted).toHaveLength(0);
    expect(report.skipped.filter((s) => s.reason === "DRAFT_FAILED")).toHaveLength(2);
  });
});
