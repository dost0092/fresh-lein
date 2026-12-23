"use client";

import { Select } from "@/components/ui/Select";
import { Overview } from "@/components/app/Overview";

import Link from "next/link";
import dynamic from "next/dynamic";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PitchLab } from "@/components/app/PitchLab";
import { useAccount } from "@/components/app/useAccount";
import { hasSupabase } from "@/lib/supabase/config";
import { DemoBanner, useSourced } from "@/components/app/ui";
import { AreaChart, Legend, type Row, type Series } from "@/components/ui/charts";
import { InlineError, Skeleton } from "@/components/ui/kit";
import { Blank, Field, Panel, Section, Seg, Sheet, Tiles, sheet } from "@/components/app/Sheet";
import type { Analytics, Campaign } from "@/lib/types";
import a from "@/components/app/analytics.module.css";

const CampaignBars = dynamic(() => import("./CampaignBars"), {
  ssr: false,
  loading: () => <Skeleton h={160} />,
});

type Range = "7" | "14" | "30";
type Metric = "sent" | "replies" | "rate";

const fmtDay = (iso: string, long = false) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", long ? { timeZone:"UTC", weekday: "short", month: "short", day: "numeric" } : { timeZone:"UTC", month: "short", day: "numeric" });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const change = (cur: number, prev: number | null) => (prev === null || prev === 0 ? null : cur / prev - 1);
const pctStr = (n: number) => `${(n * 100).toFixed(1)}%`;
export default function Page() {
  return <Suspense><AnalyticsPage /></Suspense>;
}

function AnalyticsPage() {
  const params = useSearchParams();
  const router = useRouter();
  // The lab only has sample numbers, so it is part of the sample.
  const lab = Boolean(useAccount().account.operator) || !hasSupabase;
  const view = lab && params.get("view") === "lab" ? "lab" : "perf";
  const setView = (v: string) => router.replace(v === "lab" ? "/app/analytics?view=lab" : "/app/analytics", { scroll: false });

  return (
    <Sheet title="Analytics" width="wide" sub="Compare replies, interest and outreach costs across campaigns."
      actions={<>
        {lab && <Seg label="View" value={view} onChange={setView} options={[{ id: "perf", label: "Performance" }, { id: "lab", label: "Pitch lab" }]} />}
        <Link href="/app/report" className="btn btn-ghost btn-sm"><Icon name="file" size="sm" />PDF report</Link>
      </>}>
      {view === "lab" ? <PitchLab /> : <Performance />}
    </Sheet>
  );
}

function Performance() {
  const { data, demo, error, loading, reload } = useSourced<Analytics>("/api/analytics");
  const camps = useSourced<Campaign[]>("/api/campaigns");
  const [range, setRange] = useState<Range>("14");
  const [metric, setMetric] = useState<Metric>("sent");
  const [mode, setMode] = useState<"chart" | "table">("chart");

  const calc = useMemo(() => {
    const known = data?.daily ?? [];
    const r = Number(range);
    const daily = [...known].sort((a,b) => a.date.localeCompare(b.date));
    const end = Date.parse(daily[daily.length - 1]?.date ?? "");
    const since = end - (r - 1) * 86_400_000;
    const cur = daily.filter(d => Date.parse(d.date) >= since);
    const earlier = daily.filter(d => Date.parse(d.date) >= since - r * 86_400_000 && Date.parse(d.date) < since);
    const prevRaw = earlier.length === r && cur.length === r ? earlier : null;
    const tot = (rows: typeof daily) => ({ sent: sum(rows.map((d) => d.sent)), replies: sum(rows.map((d) => d.replies)) });
    const c = tot(cur);
    const p = prevRaw ? tot(prevRaw) : null;
    const rateOf = (d: { sent: number; replies: number }) => (d.sent ? d.replies / d.sent : 0);
    const val = (d: { sent: number; replies: number }, m: Metric) => (m === "rate" ? (d.sent ? rateOf(d) : null) : d[m]);
    const rows: Row[] = cur.map((d, i) => ({
      x: d.date, label: fmtDay(d.date), tip: fmtDay(d.date, true),
      cur: val(d, metric),
      prev: prevRaw ? val(prevRaw[i], metric) : null,
    }));
    return { cur, c, p, rows, rateOf, hasPrev: !!prevRaw };
  }, [data, range, metric]);

  if (loading) return <PerfSkeleton />;
  if (error || !data) return <Panel><div style={{ padding: 16 }}><InlineError title="Couldn’t load analytics" onRetry={reload}>{error}</InlineError></div></Panel>;

  const { c, p, rows, cur, rateOf, hasPrev } = calc;
  const metricLabel = { sent: "Emails sent", replies: "Replies", rate: "Reply rate" }[metric];
  const fmt = metric === "rate" ? pctStr : (n: number) => n.toLocaleString();
  const span = cur.length ? `${fmtDay(cur[0].date)} – ${fmtDay(cur[cur.length - 1].date)}` : "";
  const series: Series[] = [
    { key: "cur", label: `${metricLabel} · ${span}`, color: "var(--series-1)" },
    ...(hasPrev ? [{ key: "prev", label: `Previous ${range}d`, color: "var(--series-2)", dashed: true }] : []),
  ];

  const funnel = [
    { key: "c", label: "Emails sent", value: data.contacted },
    ...(data.deliveryTracked === false ? [] : [{ key: "d", label: "Delivered", value: data.delivered },
    { key: "o", label: "Opened", value: data.opened }]),
    { key: "r", label: "Replies", value: data.replied },
    { key: "i", label: "Interested", value: data.interested },
  ];
  const campaigns = (camps.data ?? []).filter(x => !x.metricsUnavailable && x.contacted > 0);



  // Nothing sent yet: say what this page will show, instead of a wall of zeros.
  if (!data.contacted) {
    return (
      <>
        <Section>
          <Panel>
            <Blank photo="sales" icon="pitch-lab" title="No outreach activity yet"
              actions={<Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Start a campaign</Link>}>
              After your first send, compare response rates and see which campaigns lead to conversations.
            </Blank>
          </Panel>
        </Section>
        <Section title="What you'll see here">
          <Tiles min={240} items={[
            { icon: "volume", title: "Replies", text: "How many you wrote to, how many wrote back." },
            { icon: "target", title: "Where people drop off", text: "Emailed, replied, interested." },
            { icon: "campaign", title: "Best campaigns", text: "Best reply rate first, so you know what to keep." },
            { icon: "budget", title: "What a reply costs", text: "What you spent for each one." },
            { icon: "report", title: "PDF report", text: "One page to share.", href: "/app/report", foot: <>Open report<Icon name="arrow-right" size="xs" /></> },
          ]} />
        </Section>
      </>
    );
  }

  const top = Math.max(1, data.contacted);


  return (
    <>
      <DemoBanner show={demo} />
      {!cur.length ? (
        <Section title="Outreach" note="all time">
          <Overview label="All-time outreach" items={[
            { label: "Emails sent", icon: "send", value: data.contacted.toLocaleString(), href: "/app/campaigns" },
            { label: "Replies", icon: "reply", tone: "violet", value: data.replied.toLocaleString(), href: "/app/inbox" },
            { label: "Reply rate", icon: "pitch-lab", value: data.contacted ? pctStr(data.replied / data.contacted) : "—" },
            { label: "Interested", icon: "leads", tone: "green", value: data.interested.toLocaleString(), href: "/app/leads" },
          ]} />
          <small className={a.history}>Daily history is unavailable. These totals cover all campaigns.</small>
        </Section>
      ) : <Section title="Outreach" note={`${span}${hasPrev ? ` · vs the ${range} days before` : ""}`}
        more={<Seg label="Range" value={range} onChange={setRange} options={[{ id: "7", label: "7 days" }, { id: "14", label: "14 days" }, { id: "30", label: "30 days" }]} />}>
        <Overview label="Choose chart metric" items={([
            { k: "sent" as const, label: "Emails sent", v: c.sent.toLocaleString(), d: change(c.sent, p?.sent ?? null) },
            { k: "replies" as const, label: "Replies", v: c.replies.toLocaleString(), d: change(c.replies, p?.replies ?? null) },
            { k: "rate" as const, label: "Reply rate", v: c.sent ? pctStr(rateOf(c)) : "—", d: p && c.sent ? change(rateOf(c), rateOf(p)) : null },
          ]).map(m => ({
            label: m.label, value: m.v, selected: metric === m.k, select: () => setMetric(m.k),
            icon: m.k === "sent" ? "send" : m.k === "replies" ? "reply" : "pitch-lab",
            tone: m.k === "sent" ? undefined : m.k === "replies" ? "violet" : "green",
            hint: m.d !== null ? <span className={a.delta} data-up={m.d >= 0 || undefined}>{m.d >= 0 ? "+" : "−"}{Math.abs(Math.round(m.d * 100))}%</span> : undefined,
          }))} />
        <Panel>
          <div className={a.chartBar}>
            <Legend series={series} />
            <Seg label="Display" value={mode} onChange={setMode} options={[{ id: "chart", label: "Chart" }, { id: "table", label: "Table" }]} />
          </div>
          <div className={a.chart}>
            {!rows.length ? (
              <p className={a.none}>No sending in this period.</p>
            ) : mode === "chart" ? (
              <AreaChart data={rows} series={series} height={240} format={fmt} yFormat={metric === "rate" ? (n) => `${Math.round(n * 100)}%` : undefined} ariaLabel={`${metricLabel} per day, ${span}`} />
            ) : (
              <div className="table-wrap" style={{ maxHeight: 280, overflowY: "auto" }}>
                <table className={sheet.table}>
                  <thead><tr><th>Day</th><th className={sheet.r}>Sent</th><th className={sheet.r}>Replies</th><th className={sheet.r}>Reply rate</th></tr></thead>
                  <tbody>
                    {[...cur].reverse().map((d) => (
                      <tr key={d.date}><td>{fmtDay(d.date, true)}</td><td className={sheet.r}>{d.sent}</td><td className={sheet.r}>{d.replies}</td><td className={sheet.r}>{d.sent ? pctStr(rateOf(d)) : "—"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      </Section>}

      <Section title="Compare campaigns" note="All time" more={{ href: "/app/campaigns", label: "All campaigns" }}>
        <Panel>
          {camps.loading ? <div className={a.pad}><Skeleton h={140} /></div>
            : camps.error ? <div className={a.pad}><InlineError title="Campaigns unavailable" onRetry={camps.reload}>{camps.error}</InlineError></div>
            : !campaigns.length ? <Blank icon="campaign" title="No campaign data available" />
            : <Comparison campaigns={campaigns} />}
        </Panel>
      </Section>

      <Section title="Outreach breakdown" note="all time, every campaign">
        <Panel>
          {funnel.map((f, i) => (
            <Field key={f.key} label={f.label} help={i === 0 ? "Includes follow-ups" : funnel[i - 1].value ? `${pctStr(f.value / funnel[i - 1].value)} of ${funnel[i - 1].label.toLowerCase()}` : undefined}>
              <span className={a.bar} aria-hidden="true"><i style={{ width: `${Math.min(100, (f.value / top) * 100)}%` }} /></span>
              <span className={sheet.value}>{f.value.toLocaleString()}</span>
            </Field>
          ))}
          <div className={sheet.cardFoot}><span>{data.deliveryTracked === false ? "Delivery and opens aren’t reported." : "Some mail apps hide opens."}</span><span>{pctStr(data.interested / top)} interested per email</span></div>
        </Panel>
      </Section>

      <Section title="Estimated cost" note="All campaigns">
        <Panel>
          <Field label="Email cost" help="Before free credits and plan discounts."><span className={sheet.value}>${data.spendUsd.toLocaleString()}</span></Field>
          <Field label="Cost per reply"><span className={sheet.value}>{data.replied ? `$${(data.spendUsd / data.replied).toFixed(2)}` : "–"}</span></Field>
          <Field label="Cost per interested person" help="What one real conversation costs you."><span className={sheet.value}>{data.interested ? `$${(data.spendUsd / data.interested).toFixed(2)}` : "–"}</span></Field>
        </Panel>
      </Section>
    </>
  );
}

function PerfSkeleton() {
  return (
    <div style={{ display: "grid", gap: 34 }} aria-busy>
      <Skeleton h={320} r={12} />
      <Skeleton h={240} r={12} />
    </div>
  );
}

const metrics = { rate: "Reply rate", contacted: "Emails sent", replies: "Replies", interested: "Interested" };

function Comparison({ campaigns }: { campaigns: Campaign[] }) {
  const [sort, setSort] = useState<keyof typeof metrics>("rate");
  const [display, setDisplay] = useState<"chart" | "table">("chart");
  const value = (c: Campaign) => sort === "rate" ? c.replies / c.contacted : c[sort];
  const ranked = [...campaigns].sort((x,y) => value(y) - value(x) || y.contacted - x.contacted);
  const rows = ranked.slice(0, 6).map(c => ({
    name: c.name, value: value(c), display: sort === "rate" ? pctStr(value(c)) : value(c).toLocaleString(),
  }));

  return <>
    <div className={a.controls}>
      <span className={a.rankBy}>Rank by
        <Select label="Rank by" value={sort} onChange={v => setSort(v as keyof typeof metrics)} options={Object.entries(metrics)} />
      </span>
      <Seg label="Campaign comparison" value={display} onChange={setDisplay} options={[{ id:"chart", label:"Chart" }, { id:"table", label:"Table" }]} />
    </div>
    {display === "chart" ? <div className={a.rank}>
      <CampaignBars rows={rows} label={metrics[sort]} />
    </div> : <div className={a.scroller} tabIndex={0} role="region" aria-label="Campaign results">
      <table className={sheet.table}>
        <thead><tr><th>Campaign</th>{Object.entries(metrics).map(([id,label]) =>
          <th key={id} aria-sort={sort === id ? "descending" : undefined} className={sheet.r}>{label}</th>
        )}</tr></thead>
        <tbody>{ranked.map(c => <tr key={c.id}>
          <td><Link href={`/app/campaigns/${c.id}`} className="link">{c.name}</Link></td>
          <td className={sheet.r}>{pctStr(c.replies / c.contacted)}</td><td className={sheet.r}>{c.contacted.toLocaleString()}</td>
          <td className={sheet.r}>{c.replies.toLocaleString()}</td><td className={sheet.r}>{c.interested.toLocaleString()}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <div className={sheet.cardFoot}><span>{display === "chart" && ranked.length > rows.length ? `Top ${rows.length} of ${ranked.length} campaigns` : "Campaigns with at least one send"}</span>
      <span>Reply rate = replies ÷ emails sent</span>
    </div>
  </>;
}
