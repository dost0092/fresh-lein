"use client";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PitchLab } from "@/components/app/PitchLab";
import { DemoBanner, useSourced } from "@/components/app/ui";
import { AreaChart, BarList, Legend, type Row, type Series } from "@/components/ui/charts";
import { Card, Empty, InlineError, Segmented, Skeleton, Stat, StatRow } from "@/components/ui/kit";
import type { Analytics, Campaign } from "@/lib/types";
import s from "@/components/app/app.module.css";

type Range = "7" | "14" | "30";
type Metric = "sent" | "replies" | "rate";

const fmtDay = (iso: string, long = false) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", long ? { weekday: "short", month: "short", day: "numeric" } : { month: "short", day: "numeric" });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const change = (cur: number, prev: number | null) => (prev === null || prev === 0 ? null : cur / prev - 1);
const pctStr = (n: number) => `${(n * 100).toFixed(1)}%`;

export default function Page() {
  return <Suspense><AnalyticsPage /></Suspense>;
}

function AnalyticsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const view = params.get("view") === "lab" ? "lab" : "perf";
  const setView = (v: string) => router.replace(v === "lab" ? "/app/analytics?view=lab" : "/app/analytics", { scroll: false });

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Pitch lab</h1>
          <p className={s.pageSub}>How outreach is performing, and what to change in your pitch next.</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Segmented label="View" value={view} onChange={setView} options={[{ value: "perf", label: "Performance" }, { value: "lab", label: "Experiments" }]} />
          <Link href="/app/report" className="btn btn-ghost btn-sm"><Icon name="file" size="sm" /> Report</Link>
        </div>
      </div>
      {view === "lab" ? <PitchLab /> : <Performance />}
    </div>
  );
}

function Performance() {
  const { data, demo, error, loading } = useSourced<Analytics>("/api/analytics");
  const camps = useSourced<Campaign[]>("/api/campaigns");
  const [range, setRange] = useState<Range>("14");
  const [metric, setMetric] = useState<Metric>("sent");
  const [mode, setMode] = useState<"chart" | "table">("chart");

  const calc = useMemo(() => {
    const daily = data?.daily ?? [];
    const r = Math.min(Number(range), daily.length);
    const cur = daily.slice(-r);
    const prevRaw = daily.length >= r * 2 ? daily.slice(-r * 2, -r) : null;
    const tot = (rows: typeof daily) => ({ sent: sum(rows.map((d) => d.sent)), replies: sum(rows.map((d) => d.replies)) });
    const c = tot(cur);
    const p = prevRaw ? tot(prevRaw) : null;
    const rateOf = (d: { sent: number; replies: number }) => (d.sent ? d.replies / d.sent : 0);
    const val = (d: { sent: number; replies: number }, m: Metric) => (m === "rate" ? rateOf(d) : d[m]);
    const rows: Row[] = cur.map((d, i) => ({
      x: d.date, label: fmtDay(d.date), tip: fmtDay(d.date, true),
      cur: val(d, metric),
      prev: prevRaw ? val(prevRaw[i], metric) : null,
    }));
    return { cur, c, p, rows, rateOf, hasPrev: !!prevRaw };
  }, [data, range, metric]);

  if (loading) return <PerfSkeleton />;
  if (error || !data) return <Card><div style={{ padding: 16 }}><InlineError title="Couldn’t load analytics">{error}</InlineError></div></Card>;

  const { c, p, rows, cur, rateOf, hasPrev } = calc;
  const metricLabel = { sent: "Emails sent", replies: "Replies", rate: "Reply rate" }[metric];
  const fmt = metric === "rate" ? pctStr : (n: number) => n.toLocaleString();
  const series: Series[] = [
    { key: "cur", label: `${metricLabel} · last ${range}d`, color: "var(--series-1)" },
    ...(hasPrev ? [{ key: "prev", label: `Previous ${range}d`, color: "var(--series-2)", dashed: true }] : []),
  ];

  const funnel = [
    { key: "c", label: "Contacted", value: data.contacted },
    { key: "d", label: "Delivered", value: data.delivered },
    { key: "o", label: "Opened", value: data.opened },
    { key: "r", label: "Replied", value: data.replied },
    { key: "i", label: "Interested", value: data.interested },
  ];
  const campaigns = (camps.data ?? []).filter((x) => x.contacted > 0).sort((a, b) => b.replies / b.contacted - a.replies / a.contacted).slice(0, 6);

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <DemoBanner show={demo} />
      <Card
        pad={false}
        title="Outreach"
        sub={`${fmtDay(cur[0]?.date ?? new Date().toISOString().slice(0, 10))} – ${fmtDay(cur[cur.length - 1]?.date ?? new Date().toISOString().slice(0, 10))}${hasPrev ? ` · compared with the previous ${range} days` : ""}`}
        actions={<Segmented label="Range" value={range} onChange={setRange} options={[{ value: "7", label: "7d" }, { value: "14", label: "14d" }, { value: "30", label: "30d" }]} />}
      >
        <StatRow>
          <Stat label="Emails sent" value={c.sent.toLocaleString()} delta={change(c.sent, p?.sent ?? null)} spark={cur.map((d) => d.sent)} on={metric === "sent"} onClick={() => setMetric("sent")} />
          <Stat label="Replies" value={c.replies.toLocaleString()} delta={change(c.replies, p?.replies ?? null)} spark={cur.map((d) => d.replies)} on={metric === "replies"} onClick={() => setMetric("replies")} />
          <Stat label="Reply rate" value={pctStr(rateOf(c))} delta={p ? change(rateOf(c), rateOf(p)) : null} spark={cur.map(rateOf)} on={metric === "rate"} onClick={() => setMetric("rate")} />
          <Stat label="Interested" value={data.interested.toLocaleString()} sub={`${data.replied ? pctStr(data.interested / data.replied) : "—"} of all replies`} />
        </StatRow>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "14px 16px 0", flexWrap: "wrap" }}>
          <Legend series={series} />
          <Segmented label="Display" value={mode} onChange={setMode} options={[{ value: "chart", label: "Chart" }, { value: "table", label: "Table" }]} />
        </div>
        <div style={{ padding: "8px 16px 14px" }}>
          {!rows.length ? (
            <Empty icon="pitch-lab" title="No sending yet" action={<Link href="/app?new=1" className="btn btn-signal btn-sm">Drop your pitch deck</Link>}>Daily numbers appear after your first day of sending.</Empty>
          ) : mode === "chart" ? (
            <AreaChart data={rows} series={series} height={260} format={fmt} yFormat={metric === "rate" ? (n) => `${Math.round(n * 100)}%` : undefined} ariaLabel={`${metricLabel} per day, last ${range} days`} />
          ) : (
            <div className="table-wrap" style={{ maxHeight: 280, overflowY: "auto" }}>
              <table className="table" style={{ minWidth: 0 }}>
                <thead><tr><th>Day</th><th className="r">Sent</th><th className="r">Replies</th><th className="r">Reply rate</th></tr></thead>
                <tbody>
                  {[...cur].reverse().map((d) => (
                    <tr key={d.date}><td>{fmtDay(d.date, true)}</td><td className="r">{d.sent}</td><td className="r">{d.replies}</td><td className="r">{pctStr(rateOf(d))}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <div className="grid-2">
        <Card title="Funnel" sub="All time, every campaign" footer={<><span>Open tracking is approximate</span><span className="num">{data.contacted ? pctStr(data.interested / data.contacted) : "—"} end to end</span></>}>
          <BarList head={["Stage", "People"]} max={data.contacted} items={funnel.map((f, i) => ({
            key: f.key, label: f.label, value: f.value,
            hint: i === 0 ? "" : funnel[i - 1].value ? pctStr(f.value / funnel[i - 1].value) : "—",
          }))} />
        </Card>
        <Card title="Campaigns" sub="Ranked by reply rate" footer={<><span>{camps.data?.length ?? 0} total</span><Link href="/app/campaigns">All campaigns <Icon name="arrow-right" size="xs" /></Link></>}>
          {camps.loading ? <div style={{ display: "grid", gap: 8 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} h={28} />)}</div>
            : !campaigns.length ? <Empty icon="campaign" title="No campaigns sending yet" action={<Link href="/app?new=1" className="btn btn-ghost btn-sm">Start a campaign</Link>} />
            : <BarList head={["Campaign", "Reply rate"]} max={Math.max(...campaigns.map((x) => x.replies / x.contacted))} items={campaigns.map((x) => ({
                key: x.id, href: `/app/campaigns/${x.id}`, label: x.name, value: x.replies / x.contacted,
                display: pctStr(x.replies / x.contacted), hint: `${x.replies}/${x.contacted.toLocaleString()}`,
              }))} />}
        </Card>
      </div>

      <Card pad={false} title="Spend" sub="Sending cost across all campaigns">
        <StatRow cols={3}>
          <Stat label="Total spend" value={`$${data.spendUsd.toLocaleString()}`} />
          <Stat label="Cost per reply" value={data.replied ? `$${(data.spendUsd / data.replied).toFixed(2)}` : "—"} />
          <Stat label="Cost per interested" value={data.interested ? `$${(data.spendUsd / data.interested).toFixed(2)}` : "—"} />
        </StatRow>
      </Card>
    </div>
  );
}

function PerfSkeleton() {
  return (
    <div style={{ display: "grid", gap: 16 }} aria-busy>
      <Card pad={false} title={<Skeleton w={90} />}>
        <StatRow>{[0, 1, 2, 3].map((i) => <div key={i} style={{ padding: 16, display: "grid", gap: 10 }}><Skeleton w={80} h={12} /><Skeleton w={110} h={26} /><Skeleton h={22} /></div>)}</StatRow>
        <div style={{ padding: 16 }}><Skeleton h={250} /></div>
      </Card>
      <div className="grid-2">{[0, 1].map((i) => <Card key={i} title={<Skeleton w={80} />}><div style={{ display: "grid", gap: 8 }}>{[0, 1, 2, 3, 4].map((j) => <Skeleton key={j} h={28} />)}</div></Card>)}</div>
    </div>
  );
}
