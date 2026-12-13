"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, StatusBadge, downloadFile, toCsv, useSourced } from "@/components/app/ui";
import { InlineError, Skeleton, ui, useToast } from "@/components/ui/kit";
import { Blank, Figures, Find, Panel, Section, Seg, Sheet, sheet } from "@/components/app/Sheet";
import { useWorkspace } from "@/lib/workspace";
import type { Analytics, Campaign } from "@/lib/types";
import s from "@/components/app/app.module.css";

const trendWord = (t: number | null) => (t === null ? "last 30 days" : `${t >= 0 ? "Up" : "Down"} ${Math.abs(Math.round(t * 100))}% on the period before`);
const goalLabel: Record<string, string> = { investors: "Investors", buyers: "Buyers", customers: "Customers", partners: "Partners", hiring: "Hiring" };
type Filter = "all" | "live" | "paused" | "attention";
type Row = Campaign & { volume?: number; sending?: number; locked?: number };

export default function CampaignsPage() {
  const { data: remote, demo, error, loading, setData, reload } = useSourced<Campaign[]>("/api/campaigns");
  // Daily sends and replies drive the sparklines and the period-over-period deltas on the stat tiles.
  const { data: analytics } = useSourced<Analytics>("/api/analytics");
  const ws = useWorkspace();
  const toast = useToast();
  const [pending, setPending] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const data: Row[] | null = useMemo(() => {
    if (!remote) return null;
    const localIds = new Set(ws.campaigns.map((c) => c.id));
    return [...ws.campaigns.map((l) => ({ ...l, ...(remote.find((r) => r.id === l.id) ?? {}) })), ...remote.filter((r) => !localIds.has(r.id))];
  }, [remote, ws.campaigns]);

  const shown = (data ?? []).filter((c) =>
    (filter === "all" || (filter === "live" && (c.status === "active" || c.status === "launching")) || (filter === "paused" && (c.status === "paused" || c.status === "stopped")) || (filter === "attention" && (c.status === "review" || c.status === "failed" || c.status === "draft")))
    && (!q || c.name.toLowerCase().includes(q.toLowerCase())));

  async function setState(c: Campaign, action: "pause" | "resume", undo = true) {
    setPending(c.id);
    try {
      const res = await fetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't update.");
      const status = action === "pause" ? "paused" : "active";
      setData((list) => list?.map((x) => (x.id === c.id ? { ...x, status } : x)) ?? null);
      ws.patchCampaign(c.id, { status });
      toast({
        tone: "ok",
        title: action === "pause" ? `Campaign paused · ${c.name}` : `Campaign resumed · ${c.name}`,
        body: json.demo ? "Demo mode: the change is only shown here." : undefined,
        action: undo ? { label: "Undo", onClick: () => setState({ ...c, status }, action === "pause" ? "resume" : "pause", false) } : undefined,
      });
    } catch (e) {
      toast({ tone: "danger", title: "Couldn’t update the campaign", body: (e as Error).message });
    } finally {
      setPending(null);
    }
  }

  const all = data ?? [];
  const totals = all.reduce((a, c) => ({ contacted: a.contacted + c.contacted, replies: a.replies + c.replies, interested: a.interested + c.interested }), { contacted: 0, replies: 0, interested: 0 });
  const live = all.filter((c) => c.status === "active" || c.status === "launching").length;
  const hasPeople = all.some((c) => c.volume);
  const cols = hasPeople ? 7 : 6;
  const daily = analytics?.daily ?? [];
  const half = Math.floor(daily.length / 2);
  const sumOf = (rows: typeof daily, k: "sent" | "replies") => rows.reduce((a, d) => a + d[k], 0);
  const trend = (k: "sent" | "replies") => {
    const prev = sumOf(daily.slice(0, half), k);
    return daily.length >= 4 && prev > 0 ? sumOf(daily.slice(half), k) / prev - 1 : null;
  };
  const count = (f: Filter) => all.filter((c) => f === "live" ? c.status === "active" || c.status === "launching" : f === "paused" ? c.status === "paused" || c.status === "stopped" : c.status === "review" || c.status === "failed" || c.status === "draft").length;

  const rate = (c: Campaign) => (c.contacted ? `${((c.replies / c.contacted) * 100).toFixed(1)}%` : "–");
  const exportCsv = () => downloadFile("freshlien-campaigns.csv", toCsv(["Campaign", "Status", "People", "Emailed", "Contacted", "Replies", "Interested", "Mode", "Daily pace", "Approved at", "Last sync"], shown.map((c) => [c.name, c.status, c.volume ?? "", c.sending ?? "", c.contacted, c.replies, c.interested, c.autopilot == null ? "" : c.autopilot ? "Autopilot" : "Manual review", c.dailyPace, c.approvedAt, c.syncedAt])));

  return (
    <Sheet title="Campaigns" sub="Track outreach, review matches and manage Autopilot for each campaign."
      actions={<>
        <button className="btn btn-ghost btn-sm" disabled={!shown.length} title="Export visible campaigns" onClick={exportCsv}><Icon name="export" size="sm" />Export</button>
        <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>
      </>}>
      <DemoBanner show={demo} />

      {(loading || all.length > 0) && <Section title="Overview" note="all campaigns">
        <Panel>
          <Figures items={[
            { label: "Running", value: loading ? <Skeleton w={30} h={22} /> : live, hint: `${all.length} in total` },
            { label: "Contacted", value: loading ? <Skeleton w={60} h={22} /> : totals.contacted.toLocaleString(), hint: trendWord(trend("sent")) },
            { label: "Reply rate", value: loading ? <Skeleton w={50} h={22} /> : totals.contacted ? `${((totals.replies / totals.contacted) * 100).toFixed(1)}%` : "–", hint: `${totals.replies.toLocaleString()} ${totals.replies === 1 ? "reply" : "replies"}` },
            { label: "Interested", value: loading ? <Skeleton w={30} h={22} /> : totals.interested, hint: <Link href="/app/leads" className="link">See hot leads</Link> },
          ]} />
        </Panel>
      </Section>}

      <Section title={!loading && !all.length ? "Nothing here yet" : "All campaigns"} note={all.length ? `${shown.length} of ${all.length}` : undefined}>
        <Panel>
          {(loading || all.length > 0) && <div className={sheet.toolbar}>
            <Seg label="Filter" value={filter} onChange={setFilter} options={[
              { id: "all", label: "All", n: all.length },
              { id: "live", label: "Running", n: count("live") },
              { id: "paused", label: "Paused", n: count("paused") },
              { id: "attention", label: "Needs you", n: count("attention") },
            ]} />
            <Find value={q} onChange={setQ} placeholder="Search campaigns" />
          </div>}
          {error ? (
            <div style={{ padding: 16 }}><InlineError title="Couldn’t load campaigns" onRetry={reload}>{error}</InlineError></div>
          ) : !loading && !all.length ? (
            <Blank icon="campaign" title="No campaigns yet" actions={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
              Brief your autopilot and approve the plan once. Every campaign shows up here.
            </Blank>
          ) : !loading && !shown.length ? (
            <Blank icon="search" title="Nothing matches" actions={<button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setFilter("all"); }}>Clear filters</button>}>Try another filter or search.</Blank>
          ) : (
            <div className="table-wrap">
              <table className={`${sheet.table} ${s.campaignList}`}>
                <thead>
                  <tr><th>Campaign</th><th>Status</th>{hasPeople && <th className={sheet.r}>People</th>}<th className={sheet.r}>Contacted</th><th className={sheet.r}>Reply rate</th><th className={sheet.r}>Interested</th><th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {loading ? [0, 1, 2].map((i) => (
                    <tr key={i}><td colSpan={cols}><Skeleton h={30} /></td></tr>
                  )) : shown.map((c) => (
                    <tr key={c.id} className={ui.rowLink}>
                      <td>
                        <Link href={`/app/campaigns/${c.id}`} className={s.cellMain}>{c.name}</Link>
                        <div className={s.cellSub}>{c.stopReason === "out_of_emails" ? "Out of emails · " : c.autopilot === false ? "Manual review · " : "Autopilot · "}{c.goal ? goalLabel[c.goal] : "Outreach"}{c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</div>
                      </td>
                      <td><StatusBadge status={c.status} /></td>
                      {hasPeople && <td data-metric="People" className={sheet.r}>
                        {c.volume ? <>{c.sending}<span className={s.cellSub}> / {c.volume}</span>{c.locked ? <span className="badge" style={{ marginLeft: 6 }} title="Waiting for more emails"><Icon name="lock" size="xs" /> {c.locked}</span> : null}</> : <span className="muted">–</span>}
                      </td>}
                      <td data-metric="Contacted" className={sheet.r}>{c.contacted.toLocaleString()}</td>
                      <td data-metric="Reply rate" className={sheet.r}>{rate(c)}</td>
                      <td data-metric="Interested" className={sheet.r}>{c.interested}</td>
                      <td className={sheet.r}>
                        {c.status === "review" && <Link className="btn btn-ghost btn-xs" style={{ position: "relative", zIndex: 1 }} href={`/app/campaigns/${c.id}`}>Review</Link>}
                        {(c.status === "active" || c.status === "paused") && (
                          <button className="btn btn-ghost btn-xs" style={{ position: "relative", zIndex: 1 }} disabled={pending === c.id} onClick={() => setState(c, c.status === "paused" ? "resume" : "pause")} aria-label={c.status === "paused" ? `Resume ${c.name}` : `Pause ${c.name}`}>
                            {pending === c.id ? <Icon name="loader" size="sm" className="spin" /> : <Icon name={c.status === "paused" ? "play" : "pause"} size="sm" />}
                            {c.status === "paused" ? "Resume" : "Pause"}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </Section>
    </Sheet>
  );
}
