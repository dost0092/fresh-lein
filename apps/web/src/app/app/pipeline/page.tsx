"use client";

import { ViewSelect, RecordGuide } from "@/components/app/RecordTools";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { workspaceFetch } from "@/lib/sampleClient";
import type { IconName } from "@/components/icons";
import { DemoBanner, downloadFile, fullDate, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import { useAccount } from "@/components/app/useAccount";
import { Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import { STATUS_OF, kindOf, stageLabel, stageOf, type Kind, type Stage } from "@/lib/stages";
import type { Campaign, Reply } from "@/lib/types";
import s from "@/components/app/pipeline.module.css";
import { Blank, Find, Notice, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";

const ORDER: Stage[] = ["won", "diligence", "call", "interested", "replied", "passed"];

type Next = { text: string; icon: IconName; href?: string; tone: "due" | "go" | "calm" };
function nextFor(r: Reply, stage: Stage, property: boolean): Next {
  if (r.sentiment === "unsubscribe") return { text: "Unsubscribed", icon: "lock", tone: "calm" };
  if (r.locked) return { text: "Open reply", icon: "lock", href: "/app/billing#emails", tone: "go" };
  if (r.needsReply && stage !== "passed") return { text: "Answer", icon: "reply", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "due" };
  switch (stage) {
    case "interested": return { text: "Offer a time", icon: "calendar", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "go" };
    case "call": return { text: "Prepare for the call", icon: "note", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "calm" };
    case "diligence": return { text: property ? "Send the brochure" : "Share the data room", icon: "deal-room", href: `/app/room?${new URLSearchParams({ tab: "share", for: [r.name, r.company].filter(Boolean).join(", "), reply: r.id })}`, tone: "go" };
    case "won": return { text: "Send an update", icon: "send", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "calm" };
    case "replied": return { text: "Follow up", icon: "followup", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "calm" };
    default: return { text: "No action", icon: "check", tone: "calm" };
  }
}

export default function PipelinePage() {
  const { project } = useAccount();
  const toast = useToast();
  const replies = useSourced<Reply[]>("/api/inbox");
  const campaigns = useSourced<Campaign[]>("/api/campaigns");
  const [order, setOrder] = useState("recent");
  const [dueOnly, setDueOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<Stage | null>(null);
  const [closed, setClosed] = useState<Set<Stage>>(new Set());
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [moved, setMoved] = useState<Record<string, Stage>>({});

  const scoped = useMemo(() => {
    const camps = campaigns.data ?? [];
    const ids = new Set((project ? camps.filter((c) => !c.projectId || c.projectId === project.id) : camps).map((c) => c.id));
    return (replies.data ?? []).filter((r) => !camps.length || ids.has(r.campaignId));
  }, [replies.data, campaigns.data, project]);

  // Each person's stage is named after what their campaign is for. A heading over several kinds names them all.
  const kindFor = (r: Reply): Kind => kindOf(campaigns.data?.find((c) => c.id === r.campaignId)?.goal, project?.vertical);
  const kinds = [...new Set(scoped.map(kindFor))];
  if (!kinds.length) kinds.push(kindOf(project?.goal, project?.vertical));
  const L = Object.fromEntries(ORDER.map((st) => [st, [...new Set(kinds.map((k) => stageLabel(st, k)))].join(" / ")])) as Record<Stage, string>;
  const stageFor = (r: Reply) => moved[r.id] ?? stageOf(r);
  const q = query.trim().toLowerCase();
  const needsAnswer = (r: Reply) => r.needsReply && !r.locked && r.sentiment !== "unsubscribe" && stageFor(r) !== "passed";
  const rows = scoped.filter((r) => !dueOnly || needsAnswer(r)).filter((r) => !q || [r.name, r.company, r.title, r.campaignName, r.card?.who].some((v) => v?.toLowerCase().includes(q)));
  const groups = ORDER.map((st) => ({ st, list: rows.filter((r) => stageFor(r) === st).sort((a, b) => {
    if (order === "name") return a.name.localeCompare(b.name);
    const recent = Date.parse(b.receivedAt) - Date.parse(a.receivedAt);
    return order === "recent" ? recent : -recent;
  }) }))
    .filter((g) => g.list.length && (!only || g.st === only));

  const stages: Stage[] = ["replied", "interested", "call", "diligence", "won", "passed"];
  const counts = new Map<Stage, number>();
  for (const r of rows) {
    const st = stageFor(r);
    counts.set(st, (counts.get(st) ?? 0) + 1);
  }
  const waiting = scoped.filter(needsAnswer);
  const due = waiting.length;

  async function move(r: Reply, to: Stage) {
    const from = stageFor(r);
    if (saving.has(r.id)) return;
    setSaving(prev => new Set(prev).add(r.id));
    setMoved(m => ({ ...m, [r.id]: to }));
    try {
      const res = await workspaceFetch("/api/inbox/lead", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId: r.campaignId, personId: r.personId, status: STATUS_OF[to] }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Couldn’t save this stage.");
      toast({ title: `${r.name.split(" ")[0]} moved to ${stageLabel(to, kindFor(r))}.`, tone: "ok" });
    } catch (err) {
      setMoved(m => ({ ...m, [r.id]: from }));
      toast({ title: "Stage change reverted", body: (err as Error).message, tone: "danger" });
    } finally {
      setSaving(prev => { const next = new Set(prev); next.delete(r.id); return next; });
    }
  }

  const exportable = replies.error || campaigns.error || replies.loading || campaigns.loading ? [] : groups.flatMap((group) => group.list).filter((r) => !r.locked);
  function exportCsv() {
    const data = exportable.map((r) => [r.name, r.title, r.company, r.email, stageLabel(stageFor(r), kindFor(r)), r.campaignName, r.receivedAt]);
    downloadFile((replies.demo || campaigns.demo) ? "sample-pipeline.csv" : "pipeline.csv", toCsv(["Name", "Title", "Company", "Email", "Stage", "Campaign", "Last reply"], data));
  }

  const loading = replies.loading || campaigns.loading;

  return (
    <Sheet width="wide" eyebrow={project ? project.name : "All projects"} title="Pipeline"
      sub="Track conversations by stage and decide who needs a response."
      actions={<button className="btn btn-ghost btn-sm" onClick={exportCsv} title="Export filtered people" disabled={!exportable.length}><Icon name="export" size="sm" />Export</button>}>

      <DemoBanner show={replies.demo || campaigns.demo} />
      {loading ? <Skeleton h={360} r={12} /> : replies.error || campaigns.error ? (
        <Notice tone="warn" action={<button className="btn btn-ghost btn-sm" onClick={() => { replies.reload(); campaigns.reload(); }}>Retry</button>}>Couldn’t load the pipeline.</Notice>
      ) : !scoped.length ? (
        <>
          <Section>
            <Panel>
              <Blank icon="kanban" title="No conversations yet"
                actions={<Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Start a campaign</Link>}>
                Each reply becomes a record. Move people through stages as the conversation progresses.
              </Blank>
            </Panel>
          </Section>
          <Section title="The stages">
            <RecordGuide items={([
              { st: "replied", icon: "reply", d: "Answered, but no yes yet. The follow-up is drafted." },
              { st: "interested", icon: "success", tone: "signal", d: "Wants more. Offer a time while it's warm." },
              { st: "call", icon: "calendar", tone: "ok", d: "A call is on the calendar." },
              { st: "diligence", icon: "deal-room", d: kinds[0] === "property" ? "Coming to see it. Share the brochure and floor plans." : "Looking closer. Share the data room." },
              { st: "won", icon: "check", tone: "ok", d: kinds[0] === "property" ? "An offer is on the table." : kinds[0] === "raise" ? "They're in." : "They signed." },
              { st: "passed", icon: "pause", tone: "quiet", d: "Not now, or not a fit. Follow-ups stop." },
            ] as { st: Stage; icon: IconName; tone?: "signal" | "ok" | "quiet"; d: string }[]).map((x, i) => ({ icon: x.icon, tone: x.tone, tag: `Stage ${i + 1}`, title: L[x.st], text: x.d }))} />
          </Section>
        </>
      ) : (<>
      {due > 0 && (
        <Notice icon="reply" tone="warn" action={<Link href={`/app/inbox?id=${encodeURIComponent(waiting[0].id)}`} className="btn btn-signal btn-xs">Answer now<Icon name="arrow-right" size="xs" /></Link>}>
          <b>{due} {due === 1 ? "person is" : "people are"} waiting on you.</b> Open the first conversation to respond.
        </Notice>
      )}

      {(replies.data?.length ?? 0) >= 40 && <small className={sheet.rowAside}>Based on the latest 40 conversations across all projects.</small>}
      <Panel>
      <div className={sheet.toolbar}>
        <div className={s.stages} role="group" aria-label="Filter by stage">
          <button type="button" aria-pressed={!only} onClick={() => setOnly(null)}>All <span>{rows.length.toLocaleString()}</span></button>
          {stages.map(st => (
            <button key={st} type="button" title={`${L[st]} · ${counts.get(st) ?? 0} of ${rows.length}`} aria-pressed={only === st} onClick={() => setOnly(only === st ? null : st)}>
              <i className={s.volume} aria-hidden style={{width: `${rows.length ? 100 * (counts.get(st) ?? 0) / rows.length : 0}%`}} />
              {L[st]} <span>{(counts.get(st) ?? 0).toLocaleString()}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={sheet.toolbar}>
        <button className="btn btn-ghost btn-sm" aria-pressed={dueOnly} onClick={() => {setDueOnly(!dueOnly); setOnly(null);}}>
          <Icon name={dueOnly ? "check" : "reply"} size="sm" />Needs reply ({due})
        </button>
        <ViewSelect sort label="Order within stages" value={order} onChange={setOrder}
          options={[["recent", "Newest first"], ["old", "Oldest first"], ["name", "Name A–Z"]]} />
        <Find value={query} onChange={setQuery} placeholder="Search by name or firm" />
      </div>
      <section className={s.table} aria-label="People by stage">
        {loading ? (
          <div className={s.pad}><Skeleton h={44} /><Skeleton h={44} /><Skeleton h={44} /></div>
        ) : !groups.length ? (
          <Blank icon="kanban" title={scoped.length ? "Nobody matches" : "No conversations yet"}
            actions={scoped.length ? <button className="btn btn-ghost btn-sm" onClick={() => { setQuery(""); setOnly(null); setDueOnly(false); }}>Clear filters</button>
              : <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>}>
            {scoped.length ? "Try another name, or clear the stage filter." : "Start a campaign. Each reply becomes a record. Move people through stages as the conversation progresses."}
          </Blank>
        ) : groups.map((g) => {
          const isClosed = closed.has(g.st) && !only && !q && !dueOnly;
          return (
            <div key={g.st} className={s.group}>
              <button className={s.groupHead} disabled={!!only || !!q || dueOnly} aria-expanded={!isClosed} onClick={() => setClosed((c) => { const n = new Set(c); if (n.has(g.st)) n.delete(g.st); else n.add(g.st); return n; })}>
                <Icon name="chevron-down" size="xs" className={s.chev} />
                <span className={s.pill} data-stage={g.st}><i />{L[g.st]}</span>
                <span className={s.count}>{g.list.length}</span>
              </button>
              {!isClosed && g.list.map((r) => {
                const st = stageFor(r);
                const nx = nextFor(r, st, kindFor(r) === "property");
                return (
                  <div key={r.id} className={s.row} data-moved={moved[r.id] ? true : undefined}>
                    <Link className={s.who} href={`/app/inbox?id=${encodeURIComponent(r.id)}`}>
                      {r.locked ? <span className={s.lockMark}><Icon name="lock" size="sm" /></span> : <Person name={r.name} company={workDomain(r.email)} size={30} />}
                      <span className={s.whoText}>
                        <b>{r.locked ? (r.card?.who ?? "Locked reply") : r.name}</b>
                        <small>{r.locked ? (r.card?.facts[0] ?? r.teaser) : [r.title, r.company].filter(Boolean).join(" · ") || r.email}</small>
                      </span>
                    </Link>
                    <span className={s.camp}>{r.campaignName}</span>
                    <time className={s.when} dateTime={r.receivedAt} title={fullDate(r.receivedAt)}>{timeAgo(r.receivedAt)}</time>
                    <span className={s.do}>
                      {nx.href ? <Link href={nx.href} className={s.next} data-tone={nx.tone}><Icon name={nx.icon} size="xs" />{nx.text}</Link>
                        : <span className={s.next} data-tone="calm"><Icon name={nx.icon} size="xs" />{nx.text}</span>}
                    </span>
                    <span className={s.pick}>
                      <span className={s.pill} data-stage={st}><i /></span>
                      <select value={st} disabled={r.locked || saving.has(r.id)} onChange={(e) => void move(r, e.target.value as Stage)} aria-label={`Stage for ${r.locked ? "locked reply" : r.name}`}>
                        {ORDER.map((o) => <option key={o} value={o}>{stageLabel(o, kindFor(r))}</option>)}
                      </select>
                      <Icon name="chevron-down" size="xs" className={s.pickChev} />
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </section>
      <div className={sheet.cardFoot}><span>The same stages show in your inbox.</span><Link href="/app/integrations">Integrations <Icon name="arrow-right" size="xs" /></Link></div>
      </Panel>
      </>)}
    </Sheet>
  );
}
