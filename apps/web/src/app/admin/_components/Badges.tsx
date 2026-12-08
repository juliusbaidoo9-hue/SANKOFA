import type { ContentStatus } from "@sankofa/contracts";
import { STATUS_LABEL } from "../_lib/labels";

export function StatusBadge({ status, isLive }: { status: ContentStatus; isLive?: boolean }) {
  if (status === "SCHEDULED" && isLive) return <span className="badge badge-LIVE">Live</span>;
  return <span className={`badge badge-${status}`}>{STATUS_LABEL[status]}</span>;
}

export function AiBadge() {
  return (
    <span className="badge badge-AI" title="Drafted by the AI content pipeline">
      AI draft
    </span>
  );
}
