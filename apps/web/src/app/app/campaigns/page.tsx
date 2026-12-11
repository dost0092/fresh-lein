"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, StatusBadge, downloadFile, toCsv, useSourced } from "@/components/app/ui";
import { Card, Empty, InlineError, Search, Segmented, Skeleton, Stat, StatRow, ui, useToast } from "@/components/ui/kit";
import { useWorkspace } from "@/lib/workspace";
import type { Analytics, Campaign } from "@/lib/types";
import s from "@/components/app/app.module.css";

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
    (filter === "all" || (filter === "live" && (c.status === "active" || c.status === "launching")) || (filter === "paused" && (c.status === "paused" || c.status === "stopped")) || (filter === "attention" && (c.status === "failed" || c.status === "draft")))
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
  const live = all.filter((c) => c.status === "active").length;
  const maxRate = Math.max(0.0001, ...all.map((c) => (c.contacted ? c.replies / c.contacted : 0)));
  const hasPeople = all.some((c) => c.volume);
  const cols = hasPeople ? 8 : 7;
  const daily = analytics?.daily ?? [];
  const half = Math.floor(daily.length / 2);
  const sumOf = (rows: typeof daily, k: "sent" | "replies") => rows.reduce((a, d) => a + d[k], 0);
  const trend = (k: "sent" | "replies") => {
    const prev = sumOf(daily.slice(0, half), k);
    return daily.length >= 4 && prev > 0 ? sumOf(daily.slice(half), k) / prev - 1 : null;
  };
  const rateSpark = daily.map((d) => (d.sent ? d.replies / d.sent : 0));
  const count = (f: Filter) => all.filter((c) => f === "live" ? c.status === "active" || c.status === "launching" : f === "paused" ? c.status === "paused" || c.status === "stopped" : c.status === "failed" || c.status === "draft").length;

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Campaigns</h1>
          <p className={s.pageSub}>Everything your autopilot is sending for you.</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn btn-ghost btn-sm" disabled={!all.length} onClick={() => downloadFile("freshlien-campaigns.csv", toCsv(["Campaign", "Status", "People", "Emailed", "Contacted", "Replies", "Interested"], all.map((c) => [c.name, c.status, c.volume ?? "", c.sending ?? "", c.contacted, c.replies, c.interested])))}>
            <Icon name="export" size="sm" /> Export
          </button>
          <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" /> New campaign</Link>
        </div>
      </div>
      <DemoBanner show={demo} />

      <div style={{ display: "grid", gap: 16 }}>
        <Card pad={false}>
          <StatRow>
            <Stat label="Live" value={loading ? <Skeleton w={40} h={24} /> : live} sub={`${all.length} campaigns in total`} />
            <Stat label="Contacted" value={loading ? <Skeleton w={70} h={24} /> : totals.contacted.toLocaleString()} delta={loading ? undefined : trend("sent")} spark={daily.map((d) => d.sent)} />
            <Stat label="Reply rate" value={loading ? <Skeleton w={60} h={24} /> : totals.contacted ? `${((totals.replies / totals.contacted) * 100).toFixed(1)}%` : "—"} sub={`${totals.replies.toLocaleString()} replies`} spark={rateSpark} />
            <Stat label="Interested" value={loading ? <Skeleton w={40} h={24} /> : totals.interested} delta={loading ? undefined : trend("replies")} spark={daily.map((d) => d.replies)} sub={<Link href="/app/leads" className="link">See hot leads</Link>} />
          </StatRow>
        </Card>

        <Card pad={false}>
          <div className={ui.toolbar}>
            <Segmented label="Filter" value={filter} onChange={setFilter} options={[
              { value: "all", label: <>All <span className="muted num">{all.length}</span></> },
              { value: "live", label: <>Live <span className="muted num">{count("live")}</span></> },
              { value: "paused", label: <>Paused <span className="muted num">{count("paused")}</span></> },
              { value: "attention", label: <>Needs you <span className="muted num">{count("attention")}</span></> },
            ]} />
            <Search value={q} onChange={setQ} placeholder="Search campaigns" />
          </div>
          <div className="table-wrap">
            {error ? (
              <div style={{ padding: 16 }}><InlineError title="Couldn’t load campaigns" onRetry={reload}>{error}</InlineError></div>
            ) : !loading && !all.length ? (
              <Empty icon="campaign" title="No campaigns yet" action={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
                Give us your website and approve the plan once. Campaigns appear here.
              </Empty>
            ) : (
              <table className={`table ${ui.stickyHead}`}>
                <thead>
                  <tr><th>Campaign</th><th>Status</th>{hasPeople && <th className="r">People</th>}<th className="r">Budget</th><th className="r">Contacted</th><th className="r">Reply rate</th><th className="r">Interested</th><th /></tr>
                </thead>
                <tbody>
                  {loading ? [0, 1, 2, 3].map((i) => (
                    <tr key={i}>{[180, 70, 50, 60, 50, 110, 30, 70].slice(0, cols).map((w, j) => <td key={j} className={j > 1 ? "r" : ""}><div style={{ display: "flex", justifyContent: j > 1 ? "flex-end" : "flex-start" }}><Skeleton w={w} /></div></td>)}</tr>
                  )) : !shown.length ? (
                    <tr><td colSpan={cols}><Empty icon="search" title="Nothing matches" action={<button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setFilter("all"); }}>Clear filters</button>}>Try another filter or search.</Empty></td></tr>
                  ) : shown.map((c) => {
                    const rate = c.contacted ? c.replies / c.contacted : 0;
                    return (
                      <tr key={c.id} className={ui.rowLink}>
                        <td>
                          <Link href={`/app/campaigns/${c.id}`} className={s.cellMain}>{c.name}</Link>
                          <div className={s.cellSub}>{c.stopReason === "out_of_emails" ? "Out of emails · " : c.autopilot === false ? "Manual review · " : "Autopilot · "}{c.goal ? goalLabel[c.goal] : "Outreach"}{c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</div>
                        </td>
                        <td><StatusBadge status={c.status} /></td>
                        {hasPeople && <td className="r">
                          {c.volume ? <>{c.sending}<span className={s.cellSub}> / {c.volume}</span>{c.locked ? <span className="badge" style={{ marginLeft: 6 }} title="Waiting for more emails"><Icon name="lock" size="xs" /> {c.locked}</span> : null}</> : <span className="muted">—</span>}
                        </td>}
                        <td className="r">{c.dailyBudgetUsd !== undefined ? <>${c.dailyBudgetUsd}<span className={s.cellSub}>/day</span></> : <span className="muted">—</span>}</td>
                        <td className="r">{c.contacted.toLocaleString()}</td>
                        <td className="r">
                          <div className={ui.rate} title={`${c.replies} replies of ${c.contacted}`}>
                            <div className={ui.rateTrack}><span style={{ width: `${(rate / maxRate) * 100}%` }} /></div>
                            <span>{c.contacted ? `${(rate * 100).toFixed(1)}%` : "—"}</span>
                          </div>
                        </td>
                        <td className="r">{c.interested}</td>
                        <td>
                          <div className={s.rowActions} style={{ position: "relative", zIndex: 1 }}>
                            {(c.status === "active" || c.status === "paused") && (
                              <button className="btn btn-ghost btn-xs" disabled={pending === c.id} onClick={() => setState(c, c.status === "paused" ? "resume" : "pause")} aria-label={c.status === "paused" ? `Resume ${c.name}` : `Pause ${c.name}`}>
                                {pending === c.id ? <Icon name="loader" size="sm" className="spin" /> : c.status === "paused" ? <Icon name="play" size="sm" /> : <Icon name="pause" size="sm" />}
                                {c.status === "paused" ? "Resume" : "Pause"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
