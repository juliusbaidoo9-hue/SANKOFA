"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type {
  AdminReport,
  AdminReportList,
  ContentQuality,
  ReportStatus,
} from "@sankofa/contracts";
import { ApiError, apiFetch } from "../_lib/api";
import { REPORT_REASON_LABEL, TYPE_LABEL, formatDateTime } from "../_lib/labels";
import { useMe, useSession } from "../_lib/session";

type ReportPage = AdminReportList;

const TABS: { status: ReportStatus; label: string }[] = [
  { status: "OPEN", label: "Open" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "DISMISSED", label: "Dismissed" },
];

export default function ReportsPage() {
  const me = useMe();
  const { getToken } = useSession();
  const [status, setStatus] = useState<ReportStatus>("OPEN");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReportPage | null>(null);
  const [quality, setQuality] = useState<ContentQuality | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [flash, setFlash] = useState<{ tone: string; text: string } | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    apiFetch<ReportPage>(getToken, `/admin/reports?status=${status}&page=${page}`)
      .then(setData)
      .catch((e: Error) => setFlash({ tone: "error", text: e.message }));
    apiFetch<ContentQuality>(getToken, "/admin/quality")
      .then(setQuality)
      .catch(() => setQuality(null));
  }, [getToken, status, page, refresh]);

  async function resolve(report: AdminReport, next: "CONFIRMED" | "DISMISSED") {
    try {
      const note = notes[report.id]?.trim();
      await apiFetch(getToken, `/admin/reports/${report.id}`, {
        method: "PUT",
        body: { status: next, ...(note ? { note } : {}) },
      });
      setFlash({
        tone: "ok",
        text:
          next === "CONFIRMED"
            ? `Confirmed. Fix "${report.card.title}" and republish it.`
            : "Dismissed.",
      });
      setRefresh((r) => r + 1);
      window.dispatchEvent(new Event("cms:counts"));
    } catch (e) {
      setFlash({ tone: "error", text: e instanceof ApiError ? e.message : "Couldn't save that." });
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>Reports</h1>
          <p className="cms-sub">
            Mistakes learners flagged on live cards. Confirm a real mistake, fix the card, then
            republish. Editors never see who sent a report.
          </p>
        </div>
      </div>

      {quality && (
        <section className="quality" aria-label="Accuracy score">
          <div>
            <span className="quality-figure">
              {quality.errorsPer1000 === null ? "–" : quality.errorsPer1000}
            </span>
            <span className="quality-label">errors per 1,000 live cards</span>
          </div>
          <p className="muted">
            {quality.cardsWithConfirmedErrors} of {quality.liveCards} live cards had a confirmed
            mistake in the last {quality.windowDays} days. {quality.openReports} report
            {quality.openReports === 1 ? "" : "s"} still open.
          </p>
        </section>
      )}

      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.status}
            role="tab"
            aria-selected={status === t.status}
            onClick={() => (setStatus(t.status), setPage(1))}
          >
            {t.label}
            {data && <span className="n">{data.statusCounts[t.status]}</span>}
          </button>
        ))}
      </div>

      {flash && <div className={`notice notice-${flash.tone}`}>{flash.text}</div>}

      {data && data.items.length === 0 ? (
        <div className="empty">
          {status === "OPEN" ? "No open reports. Nice work." : "Nothing here yet."}
        </div>
      ) : (
        <ul className="report-list">
          {data?.items.map((r) => (
            <li key={r.id} className="panel report">
              <div className="report-head">
                <span className={`badge badge-REPORT-${r.reason}`}>
                  {REPORT_REASON_LABEL[r.reason]}
                </span>
                <span className="muted">{formatDateTime(r.createdAt)}</span>
              </div>
              <Link href={`/admin/cards/${r.card.id}`} className="report-card">
                {r.card.title}
              </Link>
              <div className="muted">{TYPE_LABEL[r.card.type]}</div>
              {r.message && <blockquote className="report-msg">{r.message}</blockquote>}
              {r.status === "OPEN" ? (
                me.canEdit && (
                  <div className="report-actions">
                    <input
                      className="input"
                      placeholder="Note for the team (optional)"
                      aria-label={`Note on the report about ${r.card.title}`}
                      maxLength={500}
                      value={notes[r.id] ?? ""}
                      onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })}
                    />
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => void resolve(r, "CONFIRMED")}
                    >
                      Confirm mistake
                    </button>
                    <button className="btn btn-sm" onClick={() => void resolve(r, "DISMISSED")}>
                      Dismiss
                    </button>
                  </div>
                )
              ) : (
                <p className="muted">
                  {r.status === "CONFIRMED" ? "Confirmed" : "Dismissed"} by{" "}
                  {r.resolvedBy ?? "an editor"}
                  {r.resolvedAt ? ` on ${formatDateTime(r.resolvedAt)}` : ""}
                  {r.resolutionNote ? `: ${r.resolutionNote}` : "."}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {data && pages > 1 && (
        <div className="pager">
          <button className="btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="muted">
            Page {page} of {pages}
          </span>
          <button className="btn btn-sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
