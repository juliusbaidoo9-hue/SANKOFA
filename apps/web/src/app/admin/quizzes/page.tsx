"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminQuizBankItem } from "@sankofa/contracts";
import { StatusBadge } from "../_components/Badges";
import { apiFetch } from "../_lib/api";
import { TYPE_LABEL } from "../_lib/labels";
import { useSession } from "../_lib/session";

interface Bank {
  items: AdminQuizBankItem[];
  total: number;
  page: number;
  pageSize: number;
}

export default function QuizBankPage() {
  const { getToken } = useSession();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Bank | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("q", query);
    apiFetch<Bank>(getToken, `/admin/quiz-questions?${params}`)
      .then((d) => (setData(d), setError(null)))
      .catch((e: Error) => setError(e.message));
  }, [getToken, query, page]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>Quiz bank</h1>
          <p className="cms-sub">
            Every quiz question across all cards, with how often learners get it right first time.
            Edit a question from its card.
          </p>
        </div>
        <Link href="/admin/cards/new?type=QUIZ" className="btn btn-primary">
          New quiz card
        </Link>
      </div>
      <div className="filters">
        <input
          className="input"
          type="search"
          placeholder="Search questions or card titles"
          aria-label="Search questions"
          value={q}
          onChange={(e) => (setQ(e.target.value), setPage(1))}
        />
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      {data && data.items.length === 0 ? (
        <div className="empty">No quiz questions yet.</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Question</th>
              <th>Answer</th>
              <th>Card</th>
              <th>Right first time</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((item) => (
              <tr key={item.id}>
                <td style={{ maxWidth: 420 }}>
                  <strong>{item.prompt}</strong>
                  <div className="muted">{item.options.join(" · ")}</div>
                </td>
                <td>{item.options[item.correctIndex]}</td>
                <td>
                  <Link href={`/admin/cards/${item.card.id}`} className="title-link">
                    {item.card.title}
                  </Link>
                  <div className="muted">
                    {TYPE_LABEL[item.card.type]} · <StatusBadge status={item.card.status} />
                  </div>
                </td>
                <td>
                  {item.correctRate === null ? (
                    <span className="muted">No answers yet</span>
                  ) : (
                    <>
                      {Math.round(item.correctRate * 100)}%
                      <div className="muted">{item.attempts} learners</div>
                    </>
                  )}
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
