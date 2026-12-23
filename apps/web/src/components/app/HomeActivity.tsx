"use client";

import { useSourced } from "@/components/app/ui";
import { AreaChart, Legend, type Row, type Series } from "@/components/ui/charts";
import { Skeleton } from "@/components/ui/kit";
import type { Analytics } from "@/lib/types";
import h from "./home.module.css";

const day = (iso: string, weekday?: "short") => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday, month: "short", day: "numeric" });
const SERIES: Series[] = [
  { key: "sent", label: "Emails sent", color: "var(--series-1)" },
  { key: "replies", label: "Replies", color: "var(--fg)", area: false },
];

/** The last two weeks of sending. It covers the whole account, so it says so inside a project. */
export function HomeActivity({ inProject }: { inProject: boolean }) {
  const { data, loading } = useSourced<Analytics>("/api/analytics");
  const days = [...(data?.daily ?? [])].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  const rows: Row[] = days.map((d) => ({ x: d.date, label: day(d.date), tip: day(d.date, "short"), sent: d.sent, replies: d.replies }));
  const total = (key: "sent" | "replies") => days.reduce((n, d) => n + d[key], 0).toLocaleString();
  return (
    <div className={h.activity}>
      <header>
        <h3>Last 14 days{inProject ? ", all projects" : ""}</h3>
        {rows.length > 1 && <Legend series={SERIES} />}
      </header>
      {loading ? <Skeleton h={180} />
        : rows.length > 1 ? <AreaChart data={rows} series={SERIES} height={180} ariaLabel={`${total("sent")} emails sent and ${total("replies")} replies from ${day(days[0].date)} to ${day(days[days.length - 1].date)}`} />
        : <p className={h.none}>Your daily chart starts after the first two days of sending.</p>}
    </div>
  );
}
