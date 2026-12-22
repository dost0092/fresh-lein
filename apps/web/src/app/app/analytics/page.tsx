"use client";

import { Overview } from "@/components/app/Overview";

import Link from "next/link";
import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { PitchLab } from "@/components/app/PitchLab";
import { DemoBanner, useSourced } from "@/components/app/ui";
import { AreaChart, Legend, type Row, type Series } from "@/components/ui/charts";
import { InlineError, Skeleton } from "@/components/ui/kit";
import { Blank, Field, Panel, Section, Seg, Sheet, Tiles, sheet } from "@/components/app/Sheet";
import type { Analytics, Campaign } from "@/lib/types";
import a from "@/components/app/analytics.module.css";

type Range = "7" | "14" | "30";
type Metric = "sent" | "replies" | "rate";

const fmtDay = (iso: string, long = false) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", long ? { weekday: "short", month: "short", day: "numeric" } : { month: "short", day: "numeric" });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const change = (cur: number, prev: number | null) => (prev === null || prev === 0 ? null : cur / prev - 1);
const pctStr = (n: number) => `${(n * 100).toFixed(1)}%`;
const deltaWord = (d: number | null) => (d === null ? "no earlier period" : `${d >= 0 ? "Up" : "Down"} ${Math.abs(Math.round(d * 100))}% on before`);

export default function Page() {
  return <Suspense><AnalyticsPage /></Suspense>;
}

function AnalyticsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const view = params.get("view") === "lab" ? "lab" : "perf";
  const setView = (v: string) => router.replace(v === "lab" ? "/app/analytics?view=lab" : "/app/analytics", { scroll: false });

  return (
    <Sheet title="Analytics" sub="How your outreach is performing, and what to change in the pitch next."
      actions={<>
        <Seg label="View" value={view} onChange={setView} options={[{ id: "perf", label: "Performance" }, { id: "lab", label: "Pitch lab" }]} />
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
    // Days before the first email count as zero, so "30 days" always shows 30.
    const first = known[0]?.date;
    const daily = !first || known.length >= r ? known : [
      ...Array.from({ length: r - known.length }, (_, i) => ({ date: new Date(Date.parse(`${first}T12:00:00Z`) - (r - known.length - i) * 86_400_000).toISOString().slice(0, 10), sent: 0, replies: 0 })), ...known];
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
  if (error || !data) return <Panel><div style={{ padding: 16 }}><InlineError title="Couldn’t load analytics" onRetry={reload}>{error}</InlineError></div></Panel>;

  const { c, p, rows, cur, rateOf, hasPrev } = calc;
  const metricLabel = { sent: "Emails sent", replies: "Replies", rate: "Reply rate" }[metric];
  const fmt = metric === "rate" ? pctStr : (n: number) => n.toLocaleString();
  const series: Series[] = [
    { key: "cur", label: `${metricLabel} · last ${range}d`, color: "var(--series-1)" },
    ...(hasPrev ? [{ key: "prev", label: `Previous ${range}d`, color: "var(--series-2)", dashed: true }] : []),
  ];

  const funnel = [
    { key: "c", label: "Emails sent", value: data.contacted },
    ...(data.deliveryTracked === false ? [] : [{ key: "d", label: "Delivered", value: data.delivered },
    { key: "o", label: "Opened", value: data.opened }]),
    { key: "r", label: "Replies", value: data.replied },
    { key: "i", label: "Interested", value: data.interested },
  ];
  const campaigns = (camps.data ?? []).filter((x) => x.contacted > 0).sort((a, b) => b.replies / b.contacted - a.replies / a.contacted).slice(0, 6);

  const span = `${fmtDay(cur[0]?.date ?? new Date().toISOString().slice(0, 10))} – ${fmtDay(cur[cur.length - 1]?.date ?? new Date().toISOString().slice(0, 10))}`;

  // Nothing sent yet: say what this page will show, instead of a wall of zeros.
  if (!data.contacted && !demo) {
    return (
      <>
        <Section>
          <Panel>
            <Blank icon="pitch-lab" photo="fundraising" title="Track campaign performance"
              actions={<Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Start a campaign</Link>}>
              Once a campaign is live, this page shows emails sent, replies and who is interested.
            </Blank>
          </Panel>
        </Section>
        <Section title="What you'll see here">
          <Tiles min={240} items={[
            { icon: "volume", title: "Replies", text: "How many people you reached and how many answered." },
            { icon: "target", title: "Where people drop off", text: "From emailed to replied to interested." },
            { icon: "campaign", title: "Best campaigns", text: "Ranked by reply rate, so you know which pitch to keep." },
            { icon: "budget", title: "What a reply costs", text: "Spend divided by replies, and by people who want to talk." },
            { icon: "pitch-lab", tone: "signal", tag: "Sample", title: "Pitch lab", text: "See a sample of how angles are compared, and which slides lose readers.", href: "/app/analytics?view=lab", foot: <>Open pitch lab<Icon name="arrow-right" size="xs" /></> },
            { icon: "report", title: "PDF report", text: "One page for your board, partners or clients.", href: "/app/report", foot: <>Open report<Icon name="arrow-right" size="xs" /></> },
          ]} />
        </Section>
      </>
    );
  }

  const top = Math.max(1, data.contacted);
  const best = Math.max(0.0001, ...campaigns.map((x) => x.replies / x.contacted));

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
            { k: "rate" as const, label: "Reply rate", v: pctStr(rateOf(c)), d: p ? change(rateOf(c), rateOf(p)) : null },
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
              <AreaChart data={rows} series={series} height={240} format={fmt} yFormat={metric === "rate" ? (n) => `${Math.round(n * 100)}%` : undefined} ariaLabel={`${metricLabel} per day, last ${range} days`} />
            ) : (
              <div className="table-wrap" style={{ maxHeight: 280, overflowY: "auto" }}>
                <table className={sheet.table}>
                  <thead><tr><th>Day</th><th className={sheet.r}>Sent</th><th className={sheet.r}>Replies</th><th className={sheet.r}>Reply rate</th></tr></thead>
                  <tbody>
                    {[...cur].reverse().map((d) => (
                      <tr key={d.date}><td>{fmtDay(d.date, true)}</td><td className={sheet.r}>{d.sent}</td><td className={sheet.r}>{d.replies}</td><td className={sheet.r}>{pctStr(rateOf(d))}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Panel>
      </Section>}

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

      <Section title="Best campaigns" note="by reply rate" more={{ href: "/app/campaigns", label: "All campaigns" }}>
        <Panel>
          {camps.loading ? <div className={a.pad}><Skeleton h={36} /><Skeleton h={36} /></div>
            : camps.error ? <div className={a.pad}><InlineError title="Campaigns unavailable" onRetry={camps.reload}>{camps.error}</InlineError></div> : !campaigns.length ? <Blank icon="campaign" title="No campaign has sent yet" />
            : campaigns.map((x) => (
              <Link key={x.id} href={`/app/campaigns/${x.id}`} className={a.link}>
                <Field label={x.name} help={`${x.replies} of ${x.contacted.toLocaleString()} replied · ${x.interested} interested`}>
                  <span className={a.bar} aria-hidden="true"><i style={{ width: `${((x.replies / x.contacted) / best) * 100}%` }} /></span>
                  <span className={sheet.value}>{pctStr(x.replies / x.contacted)}</span>
                </Field>
              </Link>
            ))}
        </Panel>
      </Section>

      <Section title="Spend" note="every campaign">
        <Panel>
          <Field label="Total spend" help="Reported campaign spend across all time."><span className={sheet.value}>${data.spendUsd.toLocaleString()}</span></Field>
          <Field label="Cost per reply"><span className={sheet.value}>{data.replied ? `$${(data.spendUsd / data.replied).toFixed(2)}` : "–"}</span></Field>
          <Field label="Cost per interested person" help="What one real conversation cost you."><span className={sheet.value}>{data.interested ? `$${(data.spendUsd / data.interested).toFixed(2)}` : "–"}</span></Field>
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
