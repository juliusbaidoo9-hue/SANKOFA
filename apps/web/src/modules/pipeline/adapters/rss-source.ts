import type { SourceItem, SourcePort } from "../pipeline.ports";

/** One RSS or Atom feed from an approved publisher. */
export interface FeedConfig {
  /** Who to credit on the card, e.g. "MyJoyOnline". */
  publisher: string;
  url: string;
}

/**
 * Business feeds of approved publishers (approved-sources.ts). Free, no account.
 * Override with CONTENT_PIPELINE_RSS_FEEDS ("Publisher|https://…/feed, …").
 * A feed that fails is reported in the run, the others still run.
 */
export const DEFAULT_FEEDS: readonly FeedConfig[] = [
  { publisher: "MyJoyOnline", url: "https://www.myjoyonline.com/business/feed/" },
  { publisher: "Citi Newsroom", url: "https://citinewsroom.com/category/business/feed/" },
  { publisher: "B&FT", url: "https://thebftonline.com/feed/" },
];

/** Parses "Publisher|url, Publisher|url". Entries without a valid http(s) URL are ignored. */
export function parseFeedList(value: string | undefined): FeedConfig[] {
  return (value ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const [publisher, url] = entry.includes("|") ? entry.split("|", 2) : ["", entry];
      try {
        const u = new URL(url!.trim());
        if (u.protocol !== "https:" && u.protocol !== "http:") return [];
        return [{ publisher: publisher!.trim() || u.hostname.replace(/^www\./, ""), url: u.href }];
      } catch {
        return [];
      }
    });
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  cedil: "¸",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, code: string) => {
    if (code[0] === "#") {
      const n =
        code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[code.toLowerCase()] ?? m;
  });
}

/** Text of an XML element: CDATA unwrapped, tags stripped, entities decoded, spaces squeezed. */
export function cleanText(raw: string): string {
  const unwrapped = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  // Entities first so escaped HTML (&lt;p&gt;) is stripped too.
  return decodeEntities(decodeEntities(unwrapped).replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string | null {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? m[1]! : null;
}

function atomLink(block: string): string | null {
  const links = [...block.matchAll(/<link\b([^>]*)\/?>/gi)].map((m) => m[1]!);
  const pick =
    links.find((a) => /rel=["']alternate["']/i.test(a)) ??
    links.find((a) => !/rel=/i.test(a)) ??
    links[0];
  return pick?.match(/href=["']([^"']+)["']/i)?.[1] ?? null;
}

const MAX_SUMMARY = 1000;

/** Items of an RSS 2.0 or Atom document. Items without a title, link or valid date are skipped. */
export function parseFeed(xml: string, publisher: string): SourceItem[] {
  const blocks = [
    ...[...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].map((m) => m[1]!),
    ...[...xml.matchAll(/<entry\b[^>]*>([\s\S]*?)<\/entry>/gi)].map((m) => m[1]!),
  ];
  const items: SourceItem[] = [];
  for (const block of blocks) {
    const title = cleanText(tag(block, "title") ?? "");
    const rssLink = tag(block, "link");
    const url = cleanText(rssLink && rssLink.trim() ? rssLink : (atomLink(block) ?? ""));
    const date =
      tag(block, "pubDate") ??
      tag(block, "published") ??
      tag(block, "updated") ??
      tag(block, "dc:date");
    const publishedAt = date ? new Date(cleanText(date)) : null;
    const summary = cleanText(
      tag(block, "description") ??
        tag(block, "summary") ??
        tag(block, "content:encoded") ??
        tag(block, "content") ??
        "",
    );
    if (!title || !/^https?:\/\//i.test(url) || !publishedAt || Number.isNaN(publishedAt.getTime()))
      continue;
    items.push({
      url,
      title: title.slice(0, 300),
      summary: (summary || title).slice(0, MAX_SUMMARY),
      publishedAt,
      publisher,
    });
  }
  return items;
}

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** "B&FT" -> "bft", "Citi Newsroom" -> "citi-newsroom". */
function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "feed"
  );
}

/**
 * Reads one business RSS/Atom feed of an approved Ghanaian publisher. Only the
 * headline and the feed's own short summary are used; the drafter writes the
 * card in original words and the card credits and links the article. Each feed
 * is its own source, so the run report shows which feed failed.
 */
export class RssFeedSource implements SourcePort {
  readonly id: string;

  constructor(
    private readonly feed: FeedConfig,
    private readonly fetcher: Fetcher = fetch,
    private readonly timeoutMs = 15_000,
  ) {
    this.id = `rss-${slug(feed.publisher)}`;
  }

  async fetchItems(since: Date): Promise<SourceItem[]> {
    const res = await this.fetcher(this.feed.url, {
      headers: {
        "User-Agent": "SankofaContentPipeline/1.0",
        Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.5",
      },
      signal: AbortSignal.timeout(this.timeoutMs),
    });
    if (!res.ok) throw new Error(`${this.feed.publisher} feed answered HTTP ${res.status}`);
    // Older items are dropped by the pipeline too; trimming here keeps reports short.
    return parseFeed(await res.text(), this.feed.publisher).filter((i) => i.publishedAt >= since);
  }
}
