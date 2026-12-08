import type { SourceItem, SourcePort } from "../pipeline.ports";

/**
 * Test stand-in for a real source (a licensed news API, Bank of Ghana releases).
 * Returns fixed sample items dated relative to `now`, including some the filter
 * must drop, so the whole pipeline can run without any outside account.
 * Never enabled in production.
 */
export class StubSource implements SourcePort {
  readonly id = "stub-news";

  constructor(private readonly now: () => Date = () => new Date()) {}

  async fetchItems(since: Date): Promise<SourceItem[]> {
    const hoursAgo = (h: number) => new Date(this.now().getTime() - h * 3_600_000);
    const items: SourceItem[] = [
      {
        url: "https://www.bog.gov.gh/sample/mpc-policy-rate",
        publisher: "Bank of Ghana (sample)",
        title: "Bank of Ghana keeps the policy rate unchanged",
        summary:
          "The Monetary Policy Committee held the policy rate at 27%, citing slowing inflation. Banks set their lending rates using the policy rate.",
        publishedAt: hoursAgo(5),
      },
      {
        url: "https://www.myjoyonline.com/sample/bog-holds-rate?utm_source=x",
        publisher: "MyJoyOnline (sample)",
        title: "Bank of Ghana keeps policy rate unchanged at 27%",
        summary:
          "The central bank held its policy rate, a decision that affects loans for traders.",
        publishedAt: hoursAgo(4),
      },
      {
        url: "https://statsghana.gov.gh/sample/cpi-inflation",
        publisher: "Ghana Statistical Service (sample)",
        title: "Inflation eases for the fourth month in a row",
        summary:
          "Consumer price inflation fell to 18.4% year on year. Food prices rose more slowly than non-food prices.",
        publishedAt: hoursAgo(20),
      },
      {
        url: "https://gse.com.gh/sample/treasury-bills",
        publisher: "Ghana Stock Exchange (sample)",
        title: "Treasury bill rates dip at this week's auction",
        summary:
          "The 91-day treasury bill rate fell to 24.6%. Investors bid for more than the government's target.",
        publishedAt: hoursAgo(10),
      },
      {
        url: "https://gra.gov.gh/sample/vat-registration",
        publisher: "Ghana Revenue Authority (sample)",
        title: "GRA reminds small businesses about VAT registration",
        summary:
          "Businesses with yearly sales above GH₵200,000 must register for VAT. Registration is free at any GRA office.",
        publishedAt: hoursAgo(30),
      },
      {
        url: "https://www.example-gossip.com/sample/celebrity-wedding",
        publisher: "Not approved (sample)",
        title: "Celebrity wedding shocks Accra",
        summary: "You won't believe who attended.",
        publishedAt: hoursAgo(2),
      },
      {
        url: "https://citinewsroom.com/sample/football",
        publisher: "Citi Newsroom (sample)",
        title: "Black Stars name squad for friendly match",
        summary: "The coach named 26 players for the match next week.",
        publishedAt: hoursAgo(3),
      },
      {
        url: "https://thebftonline.com/sample/old-story",
        publisher: "B&FT (sample)",
        title: "Cedi steadies against the dollar",
        summary: "The cedi traded flat against the dollar over the week.",
        publishedAt: hoursAgo(24 * 10),
      },
    ];
    // Like many feeds, this ignores `since`; the pipeline drops old items itself.
    void since;
    return items;
  }
}
