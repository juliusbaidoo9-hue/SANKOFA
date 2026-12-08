"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { AdminCardList, AdminReportList } from "@sankofa/contracts";
import { apiFetch } from "../_lib/api";
import { useSession } from "../_lib/session";
import { SignIn } from "./SignIn";

const NAV = [
  { href: "/admin", label: "Content" },
  { href: "/admin/inbox", label: "AI drafts inbox" },
  { href: "/admin/schedule", label: "Schedule" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/quizzes", label: "Quiz bank" },
  { href: "/admin/media", label: "Photos" },
  { href: "/admin/team", label: "Team", adminOnly: true },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin" || pathname.startsWith("/admin/cards");
  return pathname.startsWith(href);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { state, signOutNow, getToken } = useSession();
  const pathname = usePathname();
  const [inboxCount, setInboxCount] = useState<number | null>(null);
  const [openReports, setOpenReports] = useState<number | null>(null);
  const [countsTick, setCountsTick] = useState(0);

  // Pages fire "cms:counts" after changing something the nav badges count.
  useEffect(() => {
    const bump = () => setCountsTick((n) => n + 1);
    window.addEventListener("cms:counts", bump);
    return () => window.removeEventListener("cms:counts", bump);
  }, []);

  const signedIn = state.kind === "signedIn";
  useEffect(() => {
    if (!signedIn) return;
    // Drafts waiting for a person: AI drafts still in Draft or In review.
    Promise.all(
      ["DRAFT", "IN_REVIEW"].map((status) =>
        apiFetch<AdminCardList>(getToken, `/admin/cards?origin=AI&status=${status}`),
      ),
    )
      .then((lists) => setInboxCount(lists.reduce((n, l) => n + l.total, 0)))
      .catch(() => setInboxCount(null));
    apiFetch<AdminReportList>(getToken, "/admin/reports?status=OPEN")
      .then((l) => setOpenReports(l.total))
      .catch(() => setOpenReports(null));
  }, [signedIn, getToken, pathname, countsTick]);

  if (state.kind === "loading") {
    return (
      <div className="signin">
        <p style={{ color: "#F4F1EA" }}>Loading…</p>
      </div>
    );
  }
  if (state.kind === "signedOut") return <SignIn error={state.error} />;
  if (state.kind === "notStaff") {
    return (
      <div className="signin">
        <div className="signin-box">
          <span className="cms-logo">Sankofa</span>
          <h1 style={{ marginTop: 16 }}>No CMS access yet</h1>
          <p className="cms-sub" style={{ margin: "12px 0 20px" }}>
            {state.email ?? "This account"} is signed in but is not an editor. An admin can give
            access with{" "}
            <code>
              pnpm --filter @sankofa/web admin:grant-role -- {state.email ?? "email"} EDITOR
            </code>
            .
          </p>
          <button className="btn" onClick={() => void signOutNow()}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <header className="cms-top">
        <Link href="/admin" className="cms-logo">
          Sankofa<small>CMS</small>
        </Link>
        <nav className="cms-nav" aria-label="CMS">
          {NAV.filter((item) => !item.adminOnly || state.me.role === "ADMIN").map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
              {item.href === "/admin/inbox" && inboxCount ? (
                <span className="cms-count" aria-label={`${inboxCount} waiting`}>
                  {inboxCount}
                </span>
              ) : null}
              {item.href === "/admin/reports" && openReports ? (
                <span className="cms-count" aria-label={`${openReports} open`}>
                  {openReports}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>
        <div className="cms-user">
          <span>
            {state.me.email ?? "Signed in"} · {state.me.role.toLowerCase()}
          </span>
          <button className="btn btn-quiet btn-sm" onClick={() => void signOutNow()}>
            Sign out
          </button>
        </div>
      </header>
      <main className="cms-main">{children}</main>
    </>
  );
}
