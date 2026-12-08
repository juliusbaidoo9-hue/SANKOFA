import type { ReportCardRequest, ReportReason } from "@sankofa/contracts";

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: "WRONG_FACT", label: "A fact is wrong" },
  { value: "OUT_OF_DATE", label: "It's out of date" },
  { value: "TYPO", label: "Spelling or grammar" },
  { value: "BROKEN_LINK", label: "A link doesn't work" },
  { value: "OFFENSIVE", label: "It's offensive" },
  { value: "OTHER", label: "Something else" },
];

export const REPORT_MESSAGE_MAX = 500;

/**
 * The request to send, or null while the form isn't ready: a reason is needed,
 * and "Something else" needs a few words so editors know what to look at.
 */
export function buildReport(
  reason: ReportReason | null,
  message: string,
): ReportCardRequest | null {
  if (!reason) return null;
  const text = message.trim().slice(0, REPORT_MESSAGE_MAX);
  if (reason === "OTHER" && !text) return null;
  return text ? { reason, message: text } : { reason };
}
