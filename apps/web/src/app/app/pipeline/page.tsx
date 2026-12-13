"use client";

import { companyCount } from "@/components/app/Overview";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { DemoBanner, downloadFile, timeAgo, toCsv, useSourced } from "@/components/app/ui";
import { useAccount } from "@/components/app/useAccount";
import { Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import type { Campaign, Reply } from "@/lib/types";
import s from "@/components/app/pipeline.module.css";
import { Blank, Find, Notice, Panel, Row, Section, Sheet, sheet } from "@/components/app/Sheet";

type Stage = "won" | "diligence" | "call" | "interested" | "replied" | "passed";
const ORDER: Stage[] = ["won", "diligence", "call", "interested", "replied", "passed"];
const STATUS_OF: Record<Stage, string | null> = { won: "Won", diligence: "Demo", call: "Call booked", interested: "Hot", replied: null, passed: "Lost" };

function labels(property: boolean): Record<Stage, string> {
  return {
    won: property ? "Offer made" : "Committed",
    diligence: property ? "Viewing" : "Due diligence",
    call: "Call booked",
    interested: "Interested",
    replied: "Replied",
    passed: "Passed",
  };
}

function stageOf(r: Reply): Stage {
  const st = (r.leadStatus ?? "").toLowerCase();
  if (st === "won") return "won";
  if (st === "demo") return "diligence";
  if (st === "call booked") return "call";
  if (st === "lost" || st === "unqualified") return "passed";
  if (st === "hot") return "interested";
  if (r.sentiment === "interested") return "interested";
  if (r.sentiment === "unsubscribe" || r.sentiment === "not_now") return "passed";
  return "replied";
}

type Next = { text: string; icon: IconName; href?: string; tone: "due" | "go" | "calm" };
function nextFor(r: Reply, stage: Stage, property: boolean): Next {
  if (r.sentiment === "unsubscribe") return { text: "Unsubscribed", icon: "lock", tone: "calm" };
  if (r.locked) return { text: "Open reply", icon: "lock", href: "/app/billing#emails", tone: "go" };
  if (r.needsReply && stage !== "passed") return { text: "Answer", icon: "reply", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "due" };
  switch (stage) {
    case "interested": return { text: "Offer a time", icon: "calendar", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "go" };
    case "call": return { text: "Prepare for the call", icon: "note", href: `/app/inbox?id=${encodeURIComponent(r.id)}`, tone: "calm" };
    case "diligence": return { text: property ? "Send the brochure" : "Share the data room", icon: "deal-room", href: "/app/room", tone: "go" };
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
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<Stage | null>(null);
  const [closed, setClosed] = useState<Set<Stage>>(new Set());
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [moved, setMoved] = useState<Record<string, Stage>>({});
  const property = project?.vertical === "real_estate";
  const L = labels(property);

  const scoped = useMemo(() => {
    const camps = campaigns.data ?? [];
    const ids = new Set((project ? camps.filter((c) => !c.projectId || c.projectId === project.id) : camps).map((c) => c.id));
    return (replies.data ?? []).filter((r) => !camps.length || ids.has(r.campaignId));
  }, [replies.data, campaigns.data, project]);

  const stageFor = (r: Reply) => moved[r.id] ?? stageOf(r);
  const q = query.trim().toLowerCase();
  const rows = scoped.filter((r) => !q || [r.name, r.company, r.title, r.campaignName, r.card?.who].some((v) => v?.toLowerCase().includes(q)));
  const groups = ORDER.map((st) => ({ st, list: rows.filter((r) => stageFor(r) === st).sort((a, b) => b.receivedAt.localeCompare(a.receivedAt)) }))
    .filter((g) => g.list.length && (!only || g.st === only));

  const stages: Stage[] = ["replied", "interested", "call", "diligence", "won", "passed"];
  const counts = new Map<Stage, number>();
  for (const r of scoped) {
    const st = stageFor(r);
    counts.set(st, (counts.get(st) ?? 0) + 1);
  }
  const waiting = scoped.filter((r) => r.needsReply && !r.locked && r.sentiment !== "unsubscribe" && stageFor(r) !== "passed");
  const due = waiting.length;

  async function move(r: Reply, to: Stage) {
    const from = stageFor(r);
    if (saving.has(r.id)) return;
    setSaving(prev => new Set(prev).add(r.id));
    setMoved(m => ({ ...m, [r.id]: to }));
    try {
      const res = await fetch("/api/inbox/lead", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ campaignId: r.campaignId, personId: r.personId, status: STATUS_OF[to] }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? "Couldn’t save this stage.");
      toast({ title: `${r.name.split(" ")[0]} moved to ${L[to]}.`, tone: "ok" });
    } catch (err) {
      setMoved(m => ({ ...m, [r.id]: from }));
      toast({ title: "Stage change reverted", body: (err as Error).message, tone: "danger" });
    } finally {
      setSaving(prev => { const next = new Set(prev); next.delete(r.id); return next; });
    }
  }

  const exportable = replies.error || campaigns.error || replies.loading || campaigns.loading ? [] : groups.flatMap((group) => group.list).filter((r) => !r.locked);
  function exportCsv() {
    const data = exportable.map((r) => [r.name, r.title, r.company, r.email, L[stageFor(r)], r.campaignName, r.receivedAt]);
    downloadFile("pipeline.csv", toCsv(["Name", "Title", "Company", "Email", "Stage", "Campaign", "Last reply"], data));
  }

  const loading = replies.loading || campaigns.loading;

  return (
    <Sheet width="wide" eyebrow={project ? project.name : "All projects"} title="Pipeline"
      sub="Autopilot sorts your latest replies by stage. Select a stage to see the next action."
      actions={<button className="btn btn-ghost btn-sm" onClick={exportCsv} title="Export filtered people" disabled={!exportable.length}><Icon name="export" size="sm" />Export</button>}>

      <DemoBanner show={replies.demo || campaigns.demo} />
      {loading ? <Skeleton h={360} r={12} /> : replies.error || campaigns.error ? (
        <Notice tone="warn" action={<button className="btn btn-ghost btn-sm" onClick={() => { replies.reload(); campaigns.reload(); }}>Retry</button>}>Couldn’t load the pipeline.</Notice>
      ) : !scoped.length ? (
        <>
          <Section title="Nothing here yet">
            <Panel>
              <Blank icon="kanban" title="Your pipeline fills itself"
                actions={<Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />Start a campaign</Link>}>
                Everyone who answers lands here, sorted by how close they are to a yes. Move them along as the conversation goes.
              </Blank>
            </Panel>
          </Section>
          <Section title="The stages">
            <Panel>
              {[
                { st: "replied" as Stage, icon: "reply" as IconName, d: "Answered, but hasn't said yes yet. Your autopilot drafts the follow-up." },
                { st: "interested" as Stage, icon: "success" as IconName, d: "Wants more. Offer a time while it's warm." },
                { st: "call" as Stage, icon: "calendar" as IconName, d: "A call is on the calendar." },
                { st: "diligence" as Stage, icon: "deal-room" as IconName, d: property ? "Coming to see it. Share the brochure and floor plans." : "Looking closer. Share the data room." },
                { st: "won" as Stage, icon: "check" as IconName, d: property ? "An offer is on the table." : "They're in." },
                { st: "passed" as Stage, icon: "pause" as IconName, d: "Not now, or not a fit. Follow-ups stop on their own." },
              ].map((x) => (
                <Row key={x.st} lead={<span className={s.pill} data-stage={x.st} style={{ padding: 0, width: 32, height: 32, justifyContent: "center", borderRadius: 9 }}><Icon name={x.icon} size="sm" /></span>} title={L[x.st]} detail={x.d} wrap />
              ))}
            </Panel>
          </Section>
        </>
      ) : (<>
      {due > 0 && (
        <Notice icon="reply" tone="warn" action={<Link href={`/app/inbox?id=${encodeURIComponent(waiting[0].id)}`} className="btn btn-signal btn-xs">Answer now<Icon name="arrow-right" size="xs" /></Link>}>
          <b>{due} {due === 1 ? "person is" : "people are"} waiting on you.</b> Review the conversation and send a reply when you’re ready.
        </Notice>
      )}

      {(replies.data?.length ?? 0) >= 40 && <small className={sheet.rowAside}>Based on the latest 40 conversations across all projects.</small>}
      <Section title="Pipeline stages" note={`${scoped.length.toLocaleString()} recent conversations · ${companyCount(scoped).toLocaleString()} named companies`}>
        <div className={s.stages} role="group" aria-label="Filter by stage">
          {stages.map(st => {
            const total = counts.get(st) ?? 0;
            return (
              <button key={st} type="button" aria-pressed={only === st} onClick={() => setOnly(only === st ? null : st)}>
                <span className={s.pill} data-stage={st}><i />{L[st]}</span>
                <strong>{total.toLocaleString()}</strong>
                <span className={s.track} aria-hidden="true"><i style={{ width: `${100 * total / scoped.length}%` }} /></span>
              </button>
            );
          })}
        </div>
      </Section>
      <Section title={only ? L[only] : "People"} note={`${groups.reduce((n,g) => n + g.list.length, 0)} shown`}>
      <Panel>
      <div className={sheet.toolbar}>
        {only || query ? <button className="btn btn-ghost btn-xs" onClick={() => { setOnly(null); setQuery(""); }}>Show everyone</button> : <span className={sheet.rowAside}>Grouped by stage</span>}
        <Find value={query} onChange={setQuery} placeholder="Search by name or firm" />
      </div>
      <section className={s.table} aria-label="People by stage">
        <div className={s.cols} aria-hidden="true">
          <span>Name</span><span>Next action</span><span>Campaign</span><span>Last reply</span><span>Stage</span>
        </div>

        {loading ? (
          <div className={s.pad}><Skeleton h={44} /><Skeleton h={44} /><Skeleton h={44} /></div>
        ) : !groups.length ? (
          <Blank icon="kanban" title={scoped.length ? "Nobody matches" : "Your pipeline fills itself"}
            actions={scoped.length ? <button className="btn btn-ghost btn-sm" onClick={() => { setQuery(""); setOnly(null); }}>Clear filters</button>
              : <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>}>
            {scoped.length ? "Try another name, or clear the stage filter." : "Start a campaign and your autopilot writes to the right people. Each one who answers lands here, sorted by how close they are to a yes."}
          </Blank>
        ) : groups.map((g) => {
          const isClosed = closed.has(g.st) && !only && !q;
          return (
            <div key={g.st} className={s.group}>
              <button className={s.groupHead} disabled={!!only || !!q} aria-expanded={!isClosed} onClick={() => setClosed((c) => { const n = new Set(c); if (n.has(g.st)) n.delete(g.st); else n.add(g.st); return n; })}>
                <Icon name="chevron-down" size="xs" className={s.chev} />
                <span className={s.pill} data-stage={g.st}><i />{L[g.st]}</span>
                <span className={s.count}>{g.list.length}</span>
              </button>
              {!isClosed && g.list.map((r) => {
                const st = stageFor(r);
                const nx = nextFor(r, st, property);
                return (
                  <div key={r.id} className={s.row}>
                    <span className={s.who}>
                      {r.locked ? <span className={s.lockMark}><Icon name="lock" size="sm" /></span> : <Person name={r.name} company={workDomain(r.email)} size={30} />}
                      <span className={s.whoText}>
                        <b>{r.locked ? (r.card?.who ?? "Locked reply") : r.name}</b>
                        <small>{r.locked ? (r.card?.facts[0] ?? r.teaser) : [r.title, r.company].filter(Boolean).join(" · ") || r.email}</small>
                      </span>
                    </span>
                    <span>
                      {nx.href ? <Link href={nx.href} className={s.next} data-tone={nx.tone}><Icon name={nx.icon} size="xs" />{nx.text}</Link>
                        : <span className={s.next} data-tone="calm"><Icon name={nx.icon} size="xs" />{nx.text}</span>}
                    </span>
                    <span className={s.camp}>{r.campaignName}</span>
                    <time className={s.when} dateTime={r.receivedAt}>{timeAgo(r.receivedAt)}</time>
                    <span className={s.pick}>
                      <span className={s.pill} data-stage={st}><i /></span>
                      <select value={st} disabled={r.locked || saving.has(r.id)} onChange={(e) => void move(r, e.target.value as Stage)} aria-label={`Stage for ${r.locked ? "locked reply" : r.name}`}>
                        {ORDER.map((o) => <option key={o} value={o}>{L[o]}</option>)}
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
      <div className={sheet.cardFoot}><span>Stages sync with your inbox. {property ? "Viewings and offers" : "Calls, diligence and commitments"} you mark here also go to HubSpot when it&apos;s connected.</span><Link href="/app/integrations">Integrations →</Link></div>
      </Panel>
      </Section>
      </>)}
    </Sheet>
  );
}
