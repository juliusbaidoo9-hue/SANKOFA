"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CardTypeSchema,
  type AdminCardList,
  type CardType,
  type ContentStatus,
} from "@sankofa/contracts";
import { apiFetch } from "../_lib/api";
import { STATUS_LABEL, TYPE_LABEL, WORLD_LABEL, formatDateTime } from "../_lib/labels";
import { useMe, useSession } from "../_lib/session";
import { AiBadge, StatusBadge } from "./Badges";

interface Props {
  title: string;
  sub: string;
  /** Show only AI drafts (the inbox). */
  aiOnly?: boolean;
  tabs: readonly ContentStatus[];
  showAll?: boolean;
  initialStatus?: ContentStatus;
  emptyText: string;
}

export function ContentList({
  title,
  sub,
  aiOnly,
  tabs,
  showAll,
  initialStatus,
  emptyText,
}: Props) {
  const { getToken } = useSession();
  const me = useMe();
  const [status, setStatus] = useState<ContentStatus | undefined>(initialStatus);
  const [type, setType] = useState<CardType | "">("");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AdminCardList | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    if (aiOnly) params.set("origin", "AI");
    if (query) params.set("q", query);
    let cancelled = false;
    apiFetch<AdminCardList>(getToken, `/admin/cards?${params}`)
      .then((d) => !cancelled && (setData(d), setError(null)))
      .catch((e: Error) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, [getToken, status, type, query, page, aiOnly]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const allCount = data ? Object.values(data.statusCounts).reduce((a, b) => a + b, 0) : null;

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>{title}</h1>
          <p className="cms-sub">{sub}</p>
        </div>
        {me.canEdit && !aiOnly && (
          <Link href="/admin/cards/new" className="btn btn-primary">
            New card
          </Link>
        )}
      </div>

      <div className="tabs" role="tablist">
        {showAll && (
          <button
            role="tab"
            aria-selected={!status}
            onClick={() => (setStatus(undefined), setPage(1))}
          >
            All<span className="n">{allCount ?? ""}</span>
          </button>
        )}
        {tabs.map((s) => (
          <button
            key={s}
            role="tab"
            aria-selected={status === s}
            onClick={() => (setStatus(s), setPage(1))}
          >
            {STATUS_LABEL[s]}
            <span className="n">{data?.statusCounts[s] ?? ""}</span>
          </button>
        ))}
      </div>

      <div className="filters">
        <input
          className="input"
          type="search"
          placeholder="Search titles"
          aria-label="Search titles"
          value={q}
          onChange={(e) => (setQ(e.target.value), setPage(1))}
        />
        <select
          className="select"
          aria-label="Card type"
          value={type}
          onChange={(e) => (setType(e.target.value as CardType | ""), setPage(1))}
        >
          <option value="">All card types</option>
          {CardTypeSchema.options.map((t) => (
            <option key={t} value={t}>
              {TYPE_LABEL[t]}
            </option>
          ))}
        </select>
      </div>

      {error && <div className="notice notice-error">{error}</div>}

      {data && data.items.length === 0 ? (
        <div className="empty">{emptyText}</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Type</th>
              <th>Status</th>
              <th>Fact-check</th>
              <th>{status === "SCHEDULED" ? "Goes live" : "Updated"}</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((c) => (
              <tr key={c.id}>
                <td>
                  <Link href={`/admin/cards/${c.id}`} className="title-link">
                    {c.title}
                  </Link>
                  <div className="muted">
                    {c.worlds.map((w) => WORLD_LABEL[w]).join(", ")}
                    {c.questionCount
                      ? ` · ${c.questionCount} quiz question${c.questionCount > 1 ? "s" : ""}`
                      : ""}
                  </div>
                </td>
                <td>{TYPE_LABEL[c.type]}</td>
                <td>
                  <StatusBadge status={c.status} isLive={c.isLive} />{" "}
                  {c.origin === "AI" && !aiOnly && <AiBadge />}
                </td>
                <td>
                  {c.openClaims > 0 ? (
                    <span className="badge badge-UNCHECKED">{c.openClaims} to check</span>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="muted">
                  {formatDateTime(status === "SCHEDULED" ? c.publishedAt : c.updatedAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
