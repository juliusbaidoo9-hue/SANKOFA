/**
 * Approved sources (content pipeline, stage 1). Items from any other site are
 * dropped before ranking. Add a domain here only after the team has confirmed
 * we may use and link it. Subdomains of a listed domain are accepted.
 */
export const APPROVED_SOURCE_DOMAINS: readonly { domain: string; official: boolean }[] = [
  { domain: "bog.gov.gh", official: true }, // Bank of Ghana
  { domain: "statsghana.gov.gh", official: true }, // Ghana Statistical Service
  { domain: "gra.gov.gh", official: true }, // Ghana Revenue Authority
  { domain: "gse.com.gh", official: true }, // Ghana Stock Exchange
  { domain: "mofep.gov.gh", official: true }, // Ministry of Finance
  { domain: "sec.gov.gh", official: true }, // Securities and Exchange Commission
  { domain: "kpmg.com", official: false },
  { domain: "deloitte.com", official: false },
  { domain: "pwc.com", official: false },
  { domain: "myjoyonline.com", official: false },
  { domain: "citinewsroom.com", official: false },
  { domain: "graphic.com.gh", official: false },
  { domain: "thebftonline.com", official: false }, // Business & Financial Times
];

/** The approved entry for a URL, or null when the site is not approved. */
export function approvedSourceFor(url: string): { domain: string; official: boolean } | null {
  let host: string;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    host = parsed.hostname.toLowerCase();
  } catch {
    return null;
  }
  return (
    APPROVED_SOURCE_DOMAINS.find((s) => host === s.domain || host.endsWith(`.${s.domain}`)) ?? null
  );
}
