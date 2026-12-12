import { describe, expect, it, vi } from "vitest";
import { DrafterOutputSchema } from "../pipeline.domain";
import { getPipelineDeps } from "../pipeline.config";
import { renderDailyPulsePrompt } from "../prompt-templates";
import type { SourceItem } from "../pipeline.ports";
import { ClaudeDrafter, DEFAULT_CLAUDE_MODEL, type ClaudeMessagesClient } from "./claude-drafter";
import { cleanText, parseFeed, parseFeedList, RssFeedSource } from "./rss-source";
import { StubDrafter } from "./stub-drafter";
import { StubSource } from "./stub-source";

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Business – MyJoyOnline</title>
<item>
  <title>BoG holds policy rate at 27% &#8211; traders react</title>
  <link>https://www.myjoyonline.com/bog-holds-policy-rate/</link>
  <pubDate>Fri, 11 Dec 2026 21:27:53 +0000</pubDate>
  <description><![CDATA[<p>The Bank of Ghana kept its policy rate at 27&nbsp;percent.</p><p>The post appeared first on MyJoyOnline.</p>]]></description>
</item>
<item>
  <title>No date, skipped</title>
  <link>https://www.myjoyonline.com/no-date/</link>
</item>
<item>
  <title>Old story</title>
  <link>https://www.myjoyonline.com/old/</link>
  <pubDate>Mon, 01 Jan 2024 08:00:00 +0000</pubDate>
  <description>Old.</description>
</item>
</channel></rss>`;

const ATOM = `<feed xmlns="http://www.w3.org/2005/Atom">
<entry><title type="html">Cedi gains &amp;amp; steadies</title>
<link rel="alternate" href="https://citinewsroom.com/cedi-gains"/>
<published>2026-12-12T08:00:00Z</published>
<summary>The cedi rose 2% this week.</summary></entry></feed>`;

describe("RSS source", () => {
  it("reads RSS 2.0 items: CDATA, HTML and entities cleaned, undated items skipped", () => {
    const items = parseFeed(RSS, "MyJoyOnline");
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({
      url: "https://www.myjoyonline.com/bog-holds-policy-rate/",
      title: "BoG holds policy rate at 27% – traders react",
      summary:
        "The Bank of Ghana kept its policy rate at 27 percent. The post appeared first on MyJoyOnline.",
      publishedAt: new Date("2026-12-11T21:27:53Z"),
      publisher: "MyJoyOnline",
    });
  });

  it("reads Atom entries", () => {
    const [item] = parseFeed(ATOM, "Citi Newsroom");
    expect(item?.url).toBe("https://citinewsroom.com/cedi-gains");
    expect(item?.title).toBe("Cedi gains & steadies");
    expect(item?.publishedAt.toISOString()).toBe("2026-12-12T08:00:00.000Z");
  });

  it("strips escaped HTML", () => {
    expect(cleanText("&lt;p&gt;Hello &amp; welcome&lt;/p&gt;")).toBe("Hello & welcome");
  });

  it("fetches a feed, drops items older than `since`, and names the feed in errors", async () => {
    const ok = vi.fn(async () => new Response(RSS, { status: 200 }));
    const source = new RssFeedSource(
      { publisher: "B&FT", url: "https://thebftonline.com/feed/" },
      ok,
    );
    expect(source.id).toBe("rss-b-ft");
    const items = await source.fetchItems(new Date("2026-12-01T00:00:00Z"));
    expect(items.map((i) => i.title)).toEqual(["BoG holds policy rate at 27% – traders react"]);
    expect(ok).toHaveBeenCalledWith("https://thebftonline.com/feed/", expect.any(Object));

    const down = new RssFeedSource(
      { publisher: "B&FT", url: "https://thebftonline.com/feed/" },
      async () => new Response("", { status: 503 }),
    );
    await expect(down.fetchItems(new Date(0))).rejects.toThrow("B&FT feed answered HTTP 503");
  });

  it("parses a custom feed list", () => {
    expect(
      parseFeedList(
        "Graphic|https://www.graphic.com.gh/business.feed, https://citinewsroom.com/feed/, junk",
      ),
    ).toEqual([
      { publisher: "Graphic", url: "https://www.graphic.com.gh/business.feed" },
      { publisher: "citinewsroom.com", url: "https://citinewsroom.com/feed/" },
    ]);
  });
});

const ITEM: SourceItem = {
  url: "https://www.bog.gov.gh/news/mpc",
  title: "Bank of Ghana keeps the policy rate unchanged",
  summary: "The policy rate stays at 27%.",
  publishedAt: new Date("2026-12-12T08:00:00Z"),
  publisher: "Bank of Ghana",
};

const CARD = {
  title: "Policy rate stays at 27%",
  headline: "Loans won't get cheaper yet",
  text: "The Bank of Ghana kept its policy rate at 27%.",
  whatThisMeansForYou: "Expect bank loan rates to stay high for now.",
  quiz: {
    prompt: "What is the policy rate?",
    options: ["27%", "10%"],
    correctIndex: 0,
    explanation: "It stayed at 27%.",
  },
  facts: [{ text: "The policy rate is 27%.", aboutLivingPerson: false }],
};

function fakeClient(response: object) {
  const create = vi.fn(async () => response);
  return { client: { beta: { messages: { create } } } as unknown as ClaudeMessagesClient, create };
}

describe("Claude drafter", () => {
  it("asks for structured JSON with fallbacks and returns parsed output", async () => {
    const { client, create } = fakeClient({
      stop_reason: "end_turn",
      stop_details: null,
      content: [{ type: "text", text: JSON.stringify(CARD) }],
    });
    const drafter = new ClaudeDrafter({ apiKey: "test", client });
    expect(drafter.model).toBe(DEFAULT_CLAUDE_MODEL);
    const prompt = renderDailyPulsePrompt(ITEM, "BUSINESS");
    const out = await drafter.draft(prompt);
    expect(DrafterOutputSchema.parse(out).title).toBe(CARD.title);
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "claude-opus-5-5",
        system: prompt.system,
        messages: [{ role: "user", content: prompt.user }],
        fallbacks: "default",
        betas: ["server-side-fallback-2026-07-01"],
        output_config: expect.objectContaining({
          effort: "medium",
          format: expect.objectContaining({ type: "json_schema" }),
        }),
      }),
    );
  });

  it("uses CONTENT_PIPELINE_MODEL and fails clearly on refusals and broken JSON", async () => {
    const refused = fakeClient({
      stop_reason: "refusal",
      stop_details: { category: "cyber" },
      content: [],
    });
    const d1 = new ClaudeDrafter({
      apiKey: "k",
      model: "claude-sonnet-5-5",
      client: refused.client,
    });
    expect(d1.model).toBe("claude-sonnet-5-5");
    await expect(d1.draft(renderDailyPulsePrompt(ITEM, "BUSINESS"))).rejects.toThrow(
      "declined",
    );

    const broken = fakeClient({
      stop_reason: "end_turn",
      content: [{ type: "text", text: "{not json" }],
    });
    const d2 = new ClaudeDrafter({ apiKey: "k", client: broken.client });
    await expect(d2.draft(renderDailyPulsePrompt(ITEM, "BUSINESS"))).rejects.toThrow(
      "valid JSON",
    );
  });
});

describe("config with real parts", () => {
  it("uses the stubs outside production when no key is set", () => {
    const deps = getPipelineDeps({ NODE_ENV: "development" });
    expect(deps.sources[0]).toBeInstanceOf(StubSource);
    expect(deps.drafter).toBeInstanceOf(StubDrafter);
  });

  it("uses RSS and Claude in production, and needs the key there", () => {
    expect(() => getPipelineDeps({ NODE_ENV: "production" })).toThrow("needs ANTHROPIC_API_KEY");
    const deps = getPipelineDeps({ NODE_ENV: "production", ANTHROPIC_API_KEY: "sk-test" });
    expect(deps.drafter).toBeInstanceOf(ClaudeDrafter);
    expect(deps.drafter.model).toBe("claude-opus-5-5");
    expect(deps.sources.map((s) => s.id)).toEqual([
      "rss-myjoyonline",
      "rss-citi-newsroom",
      "rss-b-ft",
    ]);
    const custom = getPipelineDeps({
      NODE_ENV: "production",
      ANTHROPIC_API_KEY: "sk-test",
      CONTENT_PIPELINE_RSS_FEEDS: "Graphic|https://www.graphic.com.gh/business.feed",
    });
    expect(custom.sources.map((s) => s.id)).toEqual(["rss-graphic"]);
    expect(() => getPipelineDeps({ NODE_ENV: "test", CONTENT_PIPELINE_DRAFTER: "claude" })).toThrow(
      "needs ANTHROPIC_API_KEY",
    );
  });
});
