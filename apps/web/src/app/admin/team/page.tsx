"use client";

import { useEffect, useState } from "react";
import { ASSIGNABLE_ROLES, type AdminUser, type UserRole } from "@sankofa/contracts";
import { ApiError, apiFetch } from "../_lib/api";
import { formatDateTime } from "../_lib/labels";
import { useMe, useSession } from "../_lib/session";

interface UserPage {
  items: AdminUser[];
  total: number;
  page: number;
  pageSize: number;
}

const ROLE_LABEL: Record<UserRole, string> = {
  LEARNER: "Learner",
  VERIFIED_EXPERT: "Verified expert",
  EDITOR: "Editor",
  MODERATOR: "Moderator",
  ADMIN: "Admin",
  SPONSOR: "Sponsor",
};

const ROLE_HELP =
  "Editors write, check facts and publish. Moderators can read the CMS. Admins can also manage the team.";

export default function TeamPage() {
  const me = useMe();
  const { getToken } = useSession();
  const [scope, setScope] = useState<"STAFF" | "ALL">("STAFF");
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UserPage | null>(null);
  const [draft, setDraft] = useState<Record<string, UserRole>>({});
  const [flash, setFlash] = useState<{ tone: string; text: string } | null>(null);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    // Wait for a deliberate search: every search is audit-logged.
    const t = setTimeout(() => setQuery(q.trim()), 500);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (me.role !== "ADMIN") return;
    const params = new URLSearchParams({ page: String(page) });
    if (scope === "STAFF") params.set("role", "STAFF");
    if (query) params.set("q", query);
    apiFetch<UserPage>(getToken, `/admin/users?${params}`)
      .then(setData)
      .catch((e: Error) => setFlash({ tone: "error", text: e.message }));
  }, [getToken, scope, query, page, refresh, me.role]);

  if (me.role !== "ADMIN") return <div className="empty">Only admins can manage the team.</div>;

  async function save(user: AdminUser) {
    const role = draft[user.id];
    if (!role) return;
    try {
      await apiFetch(getToken, `/admin/users/${user.id}/role`, { method: "PUT", body: { role } });
      setFlash({
        tone: "ok",
        text: `${user.email ?? user.firstName ?? "They"} ${role === "LEARNER" ? "no longer has CMS access" : `is now ${ROLE_LABEL[role].toLowerCase()}`}.`,
      });
      setDraft((d) => {
        const next = { ...d };
        delete next[user.id];
        return next;
      });
      setRefresh((r) => r + 1);
    } catch (e) {
      setFlash({
        tone: "error",
        text: e instanceof ApiError ? e.message : "Couldn't change the role.",
      });
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>Team</h1>
          <p className="cms-sub">
            {ROLE_HELP} People must sign in once before you can give them a role.
          </p>
        </div>
      </div>
      <div className="tabs" role="tablist">
        <button
          role="tab"
          aria-selected={scope === "STAFF"}
          onClick={() => (setScope("STAFF"), setPage(1))}
        >
          CMS team
        </button>
        <button
          role="tab"
          aria-selected={scope === "ALL"}
          onClick={() => (setScope("ALL"), setPage(1))}
        >
          All accounts
        </button>
      </div>
      <div className="filters">
        <input
          className="input"
          type="search"
          placeholder="Find by email, phone or first name"
          aria-label="Find a person"
          value={q}
          onChange={(e) => (setQ(e.target.value), setPage(1))}
        />
      </div>
      <p className="muted" style={{ marginBottom: 12 }}>
        Searches are recorded in the audit log, because they look up personal details.
      </p>
      {flash && <div className={`notice notice-${flash.tone}`}>{flash.text}</div>}
      {data && data.items.length === 0 ? (
        <div className="empty">No one matches.</div>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th>Person</th>
              <th>Joined</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {data?.items.map((u) => {
              const self = u.id === me.userId;
              const chosen = draft[u.id] ?? u.role;
              const assignable = (ASSIGNABLE_ROLES as readonly UserRole[]).includes(u.role);
              return (
                <tr key={u.id}>
                  <td>
                    <strong>{u.email ?? u.phoneNumber ?? "No email"}</strong>
                    <div className="muted">
                      {u.firstName ?? "No name yet"}
                      {!u.isActive && " · deactivated"}
                      {self && " · you"}
                    </div>
                  </td>
                  <td className="muted">{formatDateTime(u.createdAt)}</td>
                  <td>
                    {self || !assignable ? (
                      <span>{ROLE_LABEL[u.role]}</span>
                    ) : (
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <select
                          className="select role-select"
                          aria-label={`Role for ${u.email ?? u.firstName ?? "this person"}`}
                          value={chosen}
                          onChange={(e) =>
                            setDraft({ ...draft, [u.id]: e.target.value as UserRole })
                          }
                        >
                          {ASSIGNABLE_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABEL[r]}
                            </option>
                          ))}
                        </select>
                        {chosen !== u.role && (
                          <button className="btn btn-sm btn-primary" onClick={() => void save(u)}>
                            Save
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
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
