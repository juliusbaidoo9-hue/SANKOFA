import { AiDraftInputSchema, FINANCE_DISCLAIMER } from "@sankofa/contracts";
import { describe, expect, it } from "vitest";
import { StubDrafter } from "./adapters/stub-drafter";
import { StubSource } from "./adapters/stub-source";
import { approvedSourceFor } from "./approved-sources";
import { getPipelineDeps } from "./pipeline.config";
import {
  DrafterOutputSchema,
  claimKindFor,
  filterItems,
  normaliseUrl,
  rankItems,
  titleSimilarity,
  toAiDraft,
} from "./pipeline.domain";
import { renderDailyPulsePrompt } from "./prompt-templates";

const now = new Date("2026-12-08T09:00:00Z");
const since = new Date(now.getTime() - 36 * 3_600_000);
const item = (over: Partial<{ url: string; title: string; summary: string; h: number }> = {}) => ({
  url: over.url ?? "https://www.bog.gov.gh/news/a",
  title: over.title ?? "Policy rate held",
  summary: over.summary ?? "Lending rates for SMEs stay the same.",
  publisher: "Bank of Ghana",
  publishedAt: new Date(now.getTime() - (over.h ?? 1) * 3_600_000),
});

describe("approved sources", () => {
  it("accepts listed sites and their subdomains only", () => {
    expect(approvedSourceFor("https://www.bog.gov.gh/x")?.official).toBe(true);
    expect(approvedSourceFor("https://thebftonline.com/x")?.official).toBe(false);
    expect(approvedSourceFor("https://evilbog.gov.gh/x")).toBeNull();
    expect(approvedSourceFor("https://bog.gov.gh.evil.com/x")).toBeNull();
    expect(approvedSourceFor("javascript:alert(1)")).toBeNull();
    expect(approvedSourceFor("not a url")).toBeNull();
  });
});

describe("filter", () => {
  it("drops unapproved, old, off-topic and already drafted items", () => {
    const { kept, skipped } = filterItems(
      [
        item({ url: "https://gossip.example.com/a" }),
        item({ url: "https://www.bog.gov.gh/old", h: 100 }),
        item({ url: "https://www.bog.gov.gh/shock", title: "Shocking scandal at the market" }),
        item({ url: "https://www.bog.gov.gh/done/?utm_source=x" }),
        item({ url: "https://www.bog.gov.gh/fresh", title: "Inflation falls" }),
      ],
      { since, alreadyDrafted: new Set([normaliseUrl("https://www.bog.gov.gh/done")]) },
    );
    expect(kept.map((k) => k.url)).toEqual(["https://www.bog.gov.gh/fresh"]);
    expect(skipped.map((s) => s.reason)).toEqual([
      "UNAPPROVED_SOURCE",
      "TOO_OLD",
      "OFF_TOPIC",
      "ALREADY_DRAFTED",
    ]);
  });

  it("drops another site's copy of a story that already has a card", () => {
    const { kept, skipped } = filterItems(
      [
        item({ url: "https://www.bog.gov.gh/a", title: "Bank of Ghana holds policy rate" }),
        item({
          url: "https://www.myjoyonline.com/a",
          title: "Bank of Ghana holds policy rate at 27%",
        }),
      ],
      { since, alreadyDrafted: new Set([normaliseUrl("https://www.bog.gov.gh/a")]) },
    );
    expect(kept).toEqual([]);
    expect(skipped.map((s) => s.reason).sort()).toEqual(["ALREADY_DRAFTED", "DUPLICATE"]);
  });

  it("keeps one item per story and prefers the official source", () => {
    expect(
      titleSimilarity("Bank of Ghana holds rate", "Bank of Ghana holds the rate at 27%"),
    ).toBeGreaterThan(0.6);
    const { kept, skipped } = filterItems(
      [
        item({
          url: "https://www.myjoyonline.com/a",
          title: "Bank of Ghana holds policy rate at 27%",
          h: 1,
        }),
        item({ url: "https://www.bog.gov.gh/a", title: "Bank of Ghana holds policy rate", h: 3 }),
      ],
      { since, alreadyDrafted: new Set() },
    );
    expect(kept.map((k) => k.url)).toEqual(["https://www.bog.gov.gh/a"]);
    expect(skipped[0]).toMatchObject({ reason: "DUPLICATE", detail: "https://www.bog.gov.gh/a" });
  });
});

describe("rank", () => {
  it("scores SME relevance, prefers official sources and cuts to the limit", () => {
    const { shortlisted, skipped } = rankItems(
      [
        item({
          url: "https://www.myjoyonline.com/f",
          title: "Black Stars win",
          summary: "Football.",
        }),
        item({
          url: "https://gra.gov.gh/vat",
          title: "VAT for small businesses",
          summary: "Tax rules.",
        }),
        item({
          url: "https://www.myjoyonline.com/c",
          title: "Cedi steady",
          summary: "Exchange rate flat.",
        }),
        item({
          url: "https://gse.com.gh/t",
          title: "Treasury bill rates dip",
          summary: "Investors bid.",
        }),
      ],
      now,
      2,
    );
    expect(shortlisted.map((s) => s.item.url)).toEqual([
      "https://gra.gov.gh/vat",
      "https://gse.com.gh/t",
    ]);
    expect(shortlisted[1]!.world).toBe("INVESTMENT_BANKING");
    expect(skipped.map((s) => s.reason).sort()).toEqual(["BELOW_CUTOFF", "OFF_TOPIC"]);
  });
});

describe("drafts", () => {
  it("turns facts into claims to check", () => {
    expect(claimKindFor({ text: "The rate is 27%." })).toBe("STATISTIC");
    expect(claimKindFor({ text: "The CEO resigned.", aboutLivingPerson: true })).toBe(
      "LIVING_PERSON",
    );
    expect(claimKindFor({ text: "Banks use the policy rate." })).toBe("OTHER");
  });

  it("builds a valid inbox draft with source, claims and the finance disclaimer", async () => {
    const src = item({
      url: "https://gse.com.gh/t",
      title: "Treasury bill rates dip",
      summary: "The 91-day rate fell to 24.6%. Demand was strong.",
    });
    const out = await new StubDrafter().draft(
      renderDailyPulsePrompt(src, "INVESTMENT_BANKING"),
      src,
    );
    const draft = toAiDraft(
      DrafterOutputSchema.parse(out),
      { item: src, score: 5, world: "INVESTMENT_BANKING" },
      {
        model: "stub-drafter",
        promptVersion: "daily-pulse@2026-12-08",
      },
    );
    const parsed = AiDraftInputSchema.parse(draft);
    expect(parsed).toMatchObject({
      type: "DAILY_PULSE",
      sourceUrl: "https://gse.com.gh/t",
      disclaimer: FINANCE_DISCLAIMER,
      ai: { model: "stub-drafter", promptVersion: "daily-pulse@2026-12-08" },
    });
    expect(parsed.title.startsWith("[Test]")).toBe(true);
    expect(parsed.claims).toEqual([
      {
        text: "The 91-day rate fell to 24.6%.",
        kind: "STATISTIC",
        sources: ["https://gse.com.gh/t"],
      },
    ]);
  });

  it("rejects model output that doesn't fit the card", () => {
    expect(DrafterOutputSchema.safeParse({ title: "x" }).success).toBe(false);
  });

  it("puts the editorial rules and the version in the prompt", () => {
    const p = renderDailyPulsePrompt(item(), "BUSINESS");
    expect(p.version).toBe("daily-pulse@2026-12-08");
    expect(p.system).toMatch(/Original wording only/);
    expect(p.system).toMatch(/Teach, don't advise/);
    expect(p.user).toContain("https://www.bog.gov.gh/news/a");
  });
});

describe("config", () => {
  it("needs explicit parts and refuses the stubs in production", () => {
    expect(() => getPipelineDeps({ NODE_ENV: "development" })).toThrow("not set up");
    expect(() =>
      getPipelineDeps({
        NODE_ENV: "production",
        CONTENT_PIPELINE_SOURCES: "stub",
        CONTENT_PIPELINE_DRAFTER: "stub",
      }),
    ).toThrow("can't run in production");
    expect(() =>
      getPipelineDeps({
        NODE_ENV: "development",
        CONTENT_PIPELINE_SOURCES: "reuters",
        CONTENT_PIPELINE_DRAFTER: "stub",
      }),
    ).toThrow('Unknown pipeline source "reuters"');
    const deps = getPipelineDeps({
      NODE_ENV: "test",
      CONTENT_PIPELINE_SOURCES: "stub",
      CONTENT_PIPELINE_DRAFTER: "stub",
    });
    expect(deps.sources[0]).toBeInstanceOf(StubSource);
  });
});
