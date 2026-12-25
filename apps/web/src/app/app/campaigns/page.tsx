"use client";

import { Select } from "@/components/ui/Select";
import { ViewSelect } from "@/components/app/RecordTools";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { GoalMark } from "@/components/app/GoalMark";
import { Overview } from "@/components/app/Overview";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, StatusBadge, downloadFile, toCsv, useSourced } from "@/components/app/ui";
import { InlineError, Skeleton, ui, useToast } from "@/components/ui/kit";
import { Blank, Find, Panel, Section, Seg, Sheet, sheet } from "@/components/app/Sheet";
import { Engine } from "@/components/app/Engine";
import { useWorkspace } from "@/lib/workspace";
import { workspaceFetch } from "@/lib/sampleClient";
import { dueWord } from "@/lib/setup";
import type { Campaign } from "@/lib/types";
import s from "@/components/app/app.module.css";
import controls from "@/components/app/canvas.module.css";

const goalLabel: Record<string, string> = { investors: "Investors", buyers: "Buyers", customers: "Customers", partners: "Partners", hiring: "Hiring" };
type Filter = "all" | "setup" | "live" | "paused" | "attention";
type Row = Campaign & { volume?: number; sending?: number; locked?: number };

type Column = "name" | "status" | "people" | "contacted" | "rate" | "interested";
function sortValue(c: Row, key: Column) {
  if (key === "name" || key === "status") return c[key];
  if (key === "people") return c.peopleFound ?? c.volume;
  if (c.metricsUnavailable) return;
  if (key === "rate") return c.contacted ? c.replies / c.contacted : undefined;
  return c[key];
}

/** What happens to this campaign next, in a few words. */
function nextFor(c: Campaign) {
  if (c.stopReason === "out_of_emails") return "Waits for more emails";
  if (c.status === "queued" || c.status === "setup") return c.intake?.dueAt ? `Starts ${dueWord(c.intake.dueAt)}` : "Being set up";
  if (c.status === "review" && !c.autopilot) return "Read the emails, then approve";
  if (group(c) === "live") return c.dailyPace ? `Up to ${c.dailyPace} emails a day` : "Emails go out each day";
  return c.status === "paused" ? "Nothing goes out" : c.status === "stopped" ? "Finished" : "Open it to see why";
}

function group(c: Campaign): Exclude<Filter, "all"> {
  if (c.status === "queued" || c.status === "setup") return "setup";
  if (c.status === "active" || c.status === "launching" || (c.status === "review" && c.autopilot)) return "live";
  return c.status === "paused" || c.status === "stopped" ? "paused" : "attention";
}

export default function CampaignsPage() {
  const { data: remote, demo, error, loading, setData, reload } = useSourced<Campaign[]>("/api/campaigns");
  const ws = useWorkspace();
  const toast = useToast();
  const [pending, setPending] = useState<string | null>(null);
  const [sort, setSort] = useState<{ key: Column; ascending: boolean }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [mode, setMode] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const data: Row[] | null = useMemo(() => {
    if (!remote) return null;
    const localIds = new Set(ws.campaigns.map((c) => c.id));
    return [...ws.campaigns.map((l) => ({ ...l, ...(remote.find((r) => r.id === l.id) ?? {}) })), ...remote.filter((r) => !localIds.has(r.id))];
  }, [remote, ws.campaigns]);

  const shown = (data ?? []).filter((c) =>
    (filter === "all" || group(c) === filter)
    && (!mode || c.autopilot === (mode === "auto"))
    && (!q.trim() || [c.name, c.goal && goalLabel[c.goal]].some(v => v?.toLowerCase().includes(q.trim().toLowerCase()))));

  if (sort) shown.sort((a, b) => {
    const left = sortValue(a, sort.key);
    const right = sortValue(b, sort.key);
    if (left == null || right == null) return left == null ? right == null ? 0 : 1 : -1;
    const cmp = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
    return sort.ascending ? cmp : -cmp;
  });
  const exportRows = shown.filter(c => selected.includes(c.id));
  const allSelected = !!shown.length && shown.length === exportRows.length;
  function header(key: Column, label: string) {
    const active = key === sort?.key;
    const Direction = active ? sort.ascending ? ArrowUp : ArrowDown : ArrowUpDown;
    return <th className={key === "name" || key === "status" ? undefined : sheet.r} aria-sort={active ? sort.ascending ? "ascending" : "descending" : undefined}>
      {key === "name" && <input type="checkbox" className={controls.selectRow} checked={allSelected} disabled={!shown.length}
        ref={el => { if (el) el.indeterminate = !allSelected && !!exportRows.length; }}
        aria-label="Select all visible campaigns" onChange={() => setSelected(allSelected ? [] : shown.map(c => c.id))} />}
      <button className={controls.sort} type="button" onClick={() => setSort({ key, ascending: active ? !sort.ascending : key === "name" || key === "status" })}>
        {label}<Direction size={13} aria-hidden />
      </button>
    </th>;
  }

  async function setState(c: Campaign, action: "pause" | "resume", undo = true) {
    setPending(c.id);
    try {
      const res = await workspaceFetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't update.");
      if (json.requested) { toast({ tone: "ok", title: action === "pause" ? "Pause requested" : "Resume requested", body: "Our team confirms it on the campaign page." }); return; }
      const status = action === "pause" ? "paused" : "active";
      setData((list) => list?.map((x) => (x.id === c.id ? { ...x, status } : x)) ?? null);
      ws.patchCampaign(c.id, { status });
      toast({
        tone: "ok",
        title: action === "pause" ? `Campaign paused · ${c.name}` : `Campaign resumed · ${c.name}`,
        body: json.demo ? "Sample: the change is only shown here." : undefined,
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
  const live = all.filter((c) => group(c) === "live").length;
  const hasPeople = all.some((c) => c.peopleFound != null || c.volume != null);
  const cols = hasPeople ? 7 : 6;
  const unavailable = all.some((c) => c.metricsUnavailable);
  const count = (f: Filter) => all.filter((c) => group(c) === f).length;

  const rate = (c: Campaign) => (c.contacted ? `${((c.replies / c.contacted) * 100).toFixed(1)}%` : "0%");
  const exportCsv = () => downloadFile(demo ? "sample-freshlien-campaigns.csv" : "freshlien-campaigns.csv", toCsv(["Campaign", "Status", "People found", "Emails sent", "Replies", "Interested", "Mode", "Daily pace", "Approved at", "Last sync"], (exportRows.length ? exportRows : shown).map((c) => [c.name, c.status, c.peopleFound ?? c.volume ?? "", c.metricsUnavailable ? "" : c.contacted, c.metricsUnavailable ? "" : c.replies, c.metricsUnavailable ? "" : c.interested, c.autopilot == null ? "" : c.autopilot ? "Autopilot" : "Manual review", c.dailyPace, c.approvedAt, c.syncedAt])));

  return (
    <Sheet title="Campaigns"
      actions={<>
        <button className="btn btn-ghost btn-sm" disabled={!shown.length} title={exportRows.length ? "Export selected campaigns" : "Export visible campaigns"} onClick={exportCsv}><Icon name="export" size="sm" />Export{exportRows.length ? ` (${exportRows.length})` : ""}</button>
        <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>
      </>}>
      <DemoBanner show={demo} />

      {(loading || all.length > 0) && <Overview label="Campaign results" items={[
          { label: "Running", icon: "campaign", value: loading ? null : live, hint: `${all.filter(c => c.autopilot && group(c) === "live").length} on Autopilot`, selected: filter === "live", select: () => { setFilter(filter === "live" ? "all" : "live"); setSelected([]); } },
          { label: "Emails sent", icon: "send", value: loading ? null : unavailable ? undefined : totals.contacted.toLocaleString(), hint: unavailable ? "Incomplete data" : "All time", href: "/app/analytics" },
          { label: "Reply rate", icon: "reply", tone: "violet", value: loading ? null : unavailable ? undefined : !totals.contacted ? "0%" : `${((totals.replies / totals.contacted) * 100).toFixed(1)}%`, hint: unavailable ? "Incomplete data" : `${totals.replies.toLocaleString()} ${totals.replies === 1 ? "reply" : "replies"}`, href: "/app/inbox" },
          { label: "Interested", icon: "leads", tone: "green", value: loading ? null : unavailable ? undefined : totals.interested.toLocaleString(), hint: "See who", href: "/app/leads" },
        ]} />}

      <Section>
        <Panel>
          {(loading || all.length > 0) && <div className={sheet.toolbar}>
            <Seg label="Filter" value={filter} onChange={(value: Filter) => { setFilter(value); setSelected([]); }} options={[
              { id: "all", label: "All", n: all.length },
              ...(count("setup") ? [{ id: "setup" as const, label: "Warming up", n: count("setup") }] : []),
              { id: "live", label: "Running", n: count("live") },
              { id: "paused", label: "Paused", n: count("paused") },
              { id: "attention", label: "Needs you", n: count("attention") },
            ]} />
            <ViewSelect label="Campaign mode" value={mode} onChange={v => { setMode(v); setSelected([]); }}
              options={[["", "All modes"], ["auto", "Autopilot"], ["manual", "Manual review"]]} />
            <Select label="Sort campaigns" className={controls.mobileSort} value={sort ? sort.key + (sort.ascending ? ":up" : ":down") : ""}
              onChange={(v) => {
                const [key, direction] = v.split(":");
                setSort(key ? {key: key as Column, ascending: direction === "up"} : undefined);
              }}
              options={[["", "Default order"], ...Object.entries({name:"Campaign", status:"Status", ...(hasPeople ? {people:"People"} : {}), contacted:"Sent", rate:"Reply rate", interested:"Interested"})
                .flatMap(([key, label]): [string, string][] => [[key + ":up", `${label} · ascending`], [key + ":down", `${label} · descending`]])]} />
            <Find value={q} onChange={(value) => { setQ(value); setSelected([]); }} placeholder="Search campaigns" />
          </div>}
          {!!exportRows.length && <div className={sheet.toolbar}>
            <span role="status">{exportRows.length} selected for export</span>
            <button type="button" className="btn btn-quiet btn-xs" onClick={() => setSelected([])}>Clear selection</button>
          </div>}
          {error ? (
            <div style={{ padding: 16 }}><InlineError title="Couldn’t load campaigns" onRetry={reload}>{error}</InlineError></div>
          ) : !loading && !all.length ? (
            <Blank photo="post" icon="campaign" title="No campaigns yet" actions={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
              Tell us who should hear from you. You read the email before anyone else does.
            </Blank>
          ) : !loading && !shown.length ? (
            <Blank icon="search" title="Nothing matches" actions={<button className="btn btn-ghost btn-sm" onClick={() => { setQ(""); setFilter("all"); setMode(""); setSelected([]); }}>Clear filters</button>}>Try another filter or search.</Blank>
          ) : (
            <div className="table-wrap">
              <table className={`${sheet.table} ${s.campaignList}`}>
                <thead>
                  <tr>{header("name","Campaign")}{header("status","Status")}{hasPeople && header("people","People")}{header("contacted","Sent")}{header("rate","Reply rate")}{header("interested","Interested")}<th aria-label="Actions" /></tr>
                </thead>
                <tbody>
                  {loading ? [0, 1, 2].map((i) => (
                    <tr key={i}><td colSpan={cols}><Skeleton h={30} /></td></tr>
                  )) : shown.map((c) => (
                    <tr key={c.id} className={ui.rowLink}>
                      <td>
                        <div className={s.nameCell}>
                        <input type="checkbox" className={controls.selectRow} aria-label={`Select ${c.name}`} checked={selected.includes(c.id)}
                          onChange={e => setSelected(e.target.checked ? [...selected, c.id] : selected.filter(id => id !== c.id))} />
                        <GoalMark goal={c.goal} off={group(c) === "paused"} />
                        <div>
                        <Link href={`/app/campaigns/${c.id}`} className={s.cellMain}>{c.name}</Link>
                        <div className={s.cellSub}>{c.stopReason === "out_of_emails" ? "Out of emails · " : c.autopilot == null ? "" : c.autopilot ? "Autopilot · " : "Manual review · "}{c.goal ? goalLabel[c.goal] : "Outreach"}{c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : ""}</div>
                        </div>
                        </div>
                      </td>
                      <td><StatusBadge automatic={c.autopilot} status={c.status} /><div className={s.cellSub}>{nextFor(c)}</div></td>
                      {hasPeople && <td data-metric="People" className={sheet.r}>
                        {c.peopleFound != null ? c.peopleFound.toLocaleString() : c.volume ? <>{c.sending}<span className={s.cellSub}> / {c.volume}</span>{c.locked ? <span className="badge" style={{ marginLeft: 6 }} title="Waiting for more emails"><Icon name="lock" size="xs" /> {c.locked}</span> : null}</> : <span className="muted">Finding</span>}
                      </td>}
                      <td data-metric="Sent" className={sheet.r}>{c.metricsUnavailable ? <span className="muted">Updating</span> : c.contacted.toLocaleString()}</td>
                      <td data-metric="Reply rate" className={sheet.r}>{c.metricsUnavailable ? <span className="muted">Updating</span> : rate(c)}</td>
                      <td data-metric="Interested" className={sheet.r}>{c.metricsUnavailable ? <span className="muted">Updating</span> : c.interested}</td>
                      <td className={sheet.r}>
                        {c.status === "review" && !c.autopilot && <Link className="btn btn-ghost btn-xs" style={{ position: "relative", zIndex: 1 }} href={`/app/campaigns/${c.id}`}>Review</Link>}
                        {(c.status === "active" || c.status === "paused") && (
                          <button className="btn btn-ghost btn-xs" style={{ position: "relative", zIndex: 1 }} disabled={pending !== null} onClick={() => setState(c, c.status === "paused" ? "resume" : "pause")} aria-label={c.status === "paused" ? `Resume ${c.name}` : `Pause ${c.name}`}>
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

      {!loading && !error && !all.length && <Engine />}
    </Sheet>
  );
}
