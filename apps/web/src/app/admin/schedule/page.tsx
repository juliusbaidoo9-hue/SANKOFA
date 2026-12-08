"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AdminSchedule, ScheduleEntry } from "@sankofa/contracts";
import { apiFetch } from "../_lib/api";
import { TYPE_LABEL } from "../_lib/labels";
import { useSession } from "../_lib/session";
import { AiBadge, StatusBadge } from "../_components/Badges";

// Ghana is on GMT all year; show every time in Accra time whatever the editor's laptop says.
const TZ = "Africa/Accra";
const time = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short" });

function shift(day: string, n: number) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function Entry({ e }: { e: ScheduleEntry }) {
  return (
    <li className={`sched-item sched-${e.type}`}>
      {e.publishedAt && <span className="sched-time">{time.format(new Date(e.publishedAt))}</span>}
      <Link href={`/admin/cards/${e.id}`} className="sched-title">
        {e.title}
      </Link>
      <span className="sched-meta">
        {TYPE_LABEL[e.type]} <StatusBadge status={e.status} isLive={e.isLive} />{" "}
        {e.origin === "AI" && <AiBadge />}
      </span>
    </li>
  );
}

export default function SchedulePage() {
  const { getToken } = useSession();
  const [from, setFrom] = useState<string | null>(null);
  const [data, setData] = useState<AdminSchedule | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams({ days: "7" });
    if (from) params.set("from", from);
    apiFetch<AdminSchedule>(getToken, `/admin/schedule?${params}`)
      .then((d) => (setData(d), setError(null)))
      .catch((e: Error) => setError(e.message));
  }, [getToken, from]);

  const gaps = data?.days.filter((d) => d.missingDailyPulse && d.date >= data.today).length ?? 0;

  return (
    <>
      <div className="cms-head">
        <div>
          <h1>Schedule</h1>
          <p className="cms-sub">
            What goes live each day, in Ghana time. To schedule a card, approve it, then use{" "}
            <strong>Schedule</strong> in its workflow panel.
          </p>
        </div>
      </div>

      <div className="sched-bar">
        <button
          className="btn btn-sm"
          onClick={() => data && setFrom(shift(data.from, -7))}
          disabled={!data}
        >
          ← Previous week
        </button>
        <button
          className="btn btn-sm"
          onClick={() => setFrom(null)}
          disabled={!data || data.from === data.today}
        >
          This week
        </button>
        <button
          className="btn btn-sm"
          onClick={() => data && setFrom(shift(data.from, 7))}
          disabled={!data}
        >
          Next week →
        </button>
        {data && (
          <span className="muted">
            {dayMonth.format(new Date(`${data.from}T12:00:00Z`))} to{" "}
            {dayMonth.format(new Date(`${data.to}T12:00:00Z`))}
          </span>
        )}
      </div>

      {error && <div className="notice notice-error">{error}</div>}
      {gaps > 0 && (
        <div className="notice notice-warn">
          {gaps} day{gaps === 1 ? " has" : "s have"} no Daily Pulse planned this week.
        </div>
      )}

      {data && (
        <div className="sched-week">
          {data.days.map((d) => {
            const noon = new Date(`${d.date}T12:00:00Z`);
            const isToday = d.date === data.today;
            const past = d.date < data.today;
            return (
              <section
                key={d.date}
                className={`sched-day${isToday ? " sched-today" : ""}${past ? " sched-past" : ""}`}
                aria-label={`${weekday.format(noon)} ${dayMonth.format(noon)}`}
              >
                <h2>
                  {weekday.format(noon)} <span>{dayMonth.format(noon)}</span>
                  {isToday && <em>Today</em>}
                </h2>
                {d.items.length === 0 ? (
                  <p className="muted sched-empty">Nothing planned</p>
                ) : (
                  <ul>
                    {d.items.map((e) => (
                      <Entry key={e.id} e={e} />
                    ))}
                  </ul>
                )}
                {d.missingDailyPulse && !past && <p className="sched-gap">No Daily Pulse</p>}
              </section>
            );
          })}
        </div>
      )}

      {data && (
        <section className="panel" style={{ marginTop: 24 }}>
          <div className="panel-head">
            <h2>Approved, needs a date</h2>
          </div>
          {data.unscheduled.length === 0 ? (
            <p className="muted">Every approved card has a date.</p>
          ) : (
            <ul className="sched-unscheduled">
              {data.unscheduled.map((e) => (
                <Entry key={e.id} e={e} />
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}
