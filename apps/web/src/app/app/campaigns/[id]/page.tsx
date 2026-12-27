"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { MailText } from "@/components/app/MailText";
import { Icon } from "@/components/Icon";
import { ManagedCampaign } from "@/components/app/ManagedCampaign";
import { kindOf, stageLabel, stageOf } from "@/lib/stages";
import { useUpgrade } from "@/components/app/Upgrade";
import { ReviewPanel } from "@/components/app/ReviewPanel";
import { CopyEditor, StepPerformanceTable } from "@/components/app/CampaignInsights";
import { DemoBanner, StatusBadge, downloadFile, pct, toCsv, useSourced } from "@/components/app/ui";
import { useAccount } from "@/components/app/useAccount";
import { handOffBrief } from "@/lib/brief";
import { useNamePage } from "@/lib/pageTitle";
import { useWorkspace } from "@/lib/workspace";
import { isSampleId } from "@/lib/sample";
import { workspaceFetch } from "@/lib/sampleClient";
import type { Campaign, Reply } from "@/lib/types";
import { GoalMark } from "@/components/app/GoalMark";
import { WaitingRows } from "@/components/app/Sheet";
import { Overview } from "@/components/app/Overview";
import { CampaignActivity } from "@/components/app/CampaignActivity";
import s from "@/components/app/canvas.module.css";
import t from "@/components/ui/tabs.module.css";


type NodeId = "activity" | "brief" | "audience" | "emails" | "sending" | "replies";
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

type SendLine = { state: string; tone: "ok" | "wait" | "stop"; text: string; sendingNow: boolean };

/** One sentence on whether this campaign is sending right now, and why not when it isn't. */
function SendingNow({ id, fallback }: { id: string; fallback: React.ReactNode }) {
  const line = useSourced<SendLine | null>(`/api/campaigns/${id}/status`);
  const d = line.data;
  if (!d) return <div className={s.sendLine}>{fallback}</div>;
  return (
    <p className={s.sendLine} data-tone={d.tone} role="status">
      <i aria-hidden />{d.text}
    </p>
  );
}

export default function CampaignCanvas({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const ws = useWorkspace();
  const { account, project } = useAccount();
  const { openUpgrade } = useUpgrade();
  const remote = useSourced<Campaign[]>("/api/campaigns");
  const inbox = useSourced<Reply[]>("/api/inbox");
  const [open, setOpen] = useState<NodeId>("activity");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);
  const router = useRouter();

  const local = ws.campaigns.find((c) => c.id === id);
  const server = remote.data?.find((c) => c.id === id || c.recordId === id);
  const c = local ? { ...local, ...(server ?? {}) } : server;
  // A link made before the campaign went live carries our record id: move it to the current one.
  useEffect(() => { if (server && server.id !== id) router.replace(`/app/campaigns/${server.id}`); }, [server, id, router]);
  useNamePage(c?.name);

  // Only the first load waits: the warm-up view refreshes itself, and must not blink.
  if (!ws.ready || (remote.loading && !remote.data && !local)) return <div style={{ padding: "clamp(20px, 3vw, 40px)" }}><WaitingRows label="Loading your campaign" /></div>;
  if (remote.error && !remote.data) return <div className={s.missing} role="alert">
    <b>Campaign details unavailable</b><span>{remote.error}</span>
    <button className="btn btn-outline" onClick={remote.reload}>Try again</button>
  </div>;
  if (!c) {
    return (
      <div className={s.missing}>
        <span className="icon-tile icon-tile-lg"><Icon name="campaign" size="lg" /></span>
        <h1 style={{ margin: 0, fontSize: 22 }}>Campaign not found</h1>
        <p className="muted" style={{ margin: 0 }}>Check the link, and that you’re in the right account.</p>
        <Link href="/app/campaigns" className="btn btn-ghost btn-sm"><Icon name="arrow-left" size="sm" /> All campaigns</Link>
      </div>
    );
  }

  if (c.managed) return <ManagedCampaign c={c} reload={remote.reload} />;

  const p = local?.proposal ?? c.proposal;
  const kind = kindOf(c.goal, project?.vertical);
  const answered = (inbox.data ?? []).filter((r) => r.campaignId === id);
  const volume = c.peopleFound ?? local?.volume;
  const sent = c.metricsUnavailable ? "Some" : c.contacted.toLocaleString();
  const goal = p?.goal ?? c.goal;
  const target = goal ? goal[0].toUpperCase() + goal.slice(1) : "Outreach";
  const locked = local?.locked ?? 0;
  const people = local?.people ?? [];

  async function toggle() {
    const action = c!.status === "paused" ? "resume" : "pause";
    setBusy(true); setNote("");
    try {
      const res = await workspaceFetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't update.");
      ws.patchCampaign(id, { status: action === "pause" ? "paused" : "active" });
      remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, status: action === "pause" ? "paused" : "active" } : x)) ?? null);
      if (json.demo) setNote("Sample: the change is only shown here.");
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }

  async function setAutopilot(on: boolean) {
    setBusy(true); setNote("");
    try {
      const res = await workspaceFetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: on ? "autopilot-on" : "autopilot-off" }) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't update.");
      remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, autopilot: on } : x)) ?? null);
      setNote(on ? "Autopilot on. New people get emailed without waiting for you." : "Autopilot off. New people wait for your OK.");
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }

  async function archive() {
    if (!confirmArchive) { setConfirmArchive(true); window.setTimeout(() => setConfirmArchive(false), 4000); return; }
    setBusy(true); setNote("");
    try {
      const res = await workspaceFetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "archive" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't archive.");
      ws.patchCampaign(id, { status: "stopped" });
      router.push("/app/campaigns");
    } catch (e) { setNote((e as Error).message); setBusy(false); }
  }

  function exportPeople() {
    downloadFile(`${isSampleId(id) ? "sample-" : ""}${c!.name.replace(/\W+/g, "-").toLowerCase()}-people.csv`,
      toCsv(["Name", "Title", "Company", "Location", "LinkedIn"], people.map((x) => [x.name, x.title, x.company, x.location, x.linkedin])));
  }

  const unlock = () => openUpgrade(`${locked} people in “${c!.name}” are found and waiting. Add emails to reach them too.`);

  const rate = c.contacted ? `${pct(c.replies, c.contacted)} reply rate` : "None yet";
  const nodes: { id: NodeId; name: string; hint: string }[] = [
    { id: "activity", name: "Activity", hint: "Who wrote back" },
    { id: "brief", name: "Brief", hint: "What you asked for" },
    { id: "audience", name: "Audience", hint: locked ? `${locked} locked` : "People found" },
    { id: "emails", name: "Emails", hint: "The sequence and its wording" },
    { id: "sending", name: "Sending", hint: "Pace and budget" },
    { id: "replies", name: "Results", hint: "Replies by email" },
  ];

  return (
    <div className={s.wrap}>
      <section className={s.board}>
        <div className={s.head}>
          <div>
            <Link href="/app/campaigns" className={s.back} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><Icon name="arrow-left" size="xs" /> Campaigns</Link>
            <h1 className={s.title}><GoalMark goal={goal} off={c.status !== "active"} />{c.name}</h1>
            {p?.audienceSummary && <p className={s.sub}>{p.audienceSummary}</p>}
            {!isSampleId(id) && <button type="button" className={s.campaignId} aria-label="Copy campaign ID" title={id} onClick={async () => {
              try { await navigator.clipboard.writeText(id); setNote("Campaign ID copied."); }
              catch { setNote("Unable to copy. Select the campaign ID manually."); }
            }}><span>{id}</span><Icon name="copy" size="xs" /></button>}
            <SendingNow key={`${id}-${c.status}-${c.autopilot}`} id={id} fallback={<StatusBadge automatic={c.autopilot} status={c.status} />} />
          </div>
          <div className={s.actions}>
            <label className="btn btn-ghost btn-sm" style={{ gap: 8 }} title="Autopilot approves new people and keeps sending at your daily pace">
              <input type="checkbox" checked={c.autopilot === true} disabled={busy} onChange={(e) => setAutopilot(e.target.checked)} /> Autopilot
            </label>
            {(c.status === "active" || c.status === "paused" || c.status === "launching") && (
              <button className={c.status === "paused" ? s.run : "btn btn-ghost btn-sm"} onClick={toggle} disabled={busy}>
                {c.status === "paused" ? <><Icon name="play" size="sm" /> Resume</> : <><Icon name="pause" size="sm" /> Pause</>}
              </button>
            )}
            <button className="btn btn-quiet btn-sm" onClick={archive} disabled={busy} aria-live="polite">
              <Icon name="archive" size="sm" />{confirmArchive ? "Click again to archive" : "Archive"}
            </button>
          </div>
        </div>
        <DemoBanner show={Boolean(local?.demo) || isSampleId(id)} spaced />
        {c.metricsUnavailable && <p className={s.note} role="alert">Performance data couldn’t load. <button className="btn btn-ghost btn-xs" onClick={remote.reload}>Try again</button></p>}
        {c.status === "review" && (
          <ReviewPanel key={id} automatic={!!c.autopilot} id={id} goal={goal} onApproved={(demo) => {
            ws.patchCampaign(id, { status: "active" });
            remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, status: "active" } : x)) ?? null);
            setNote(demo ? "Sample: approval is only shown here." : "Approved. The first emails go out within the day.");
          }} />
        )}
        {c.stopReason === "out_of_emails" && (
          <p className={s.note} style={{ marginBottom: 12 }}>
            Paused because your emails ran out. It starts again on its own when you <Link className="link" href="/app/billing#emails">add emails</Link>.
          </p>
        )}
        {note && <p role="status" className={s.note} style={{ marginBottom: 12 }}>{note}</p>}

      </section>
      <div className={s.inspector}>
        {c.status !== "review" && <Overview label="Campaign results" items={[
          { label: "Found", icon: "people", value: volume ?? "Finding", hint: target, select: () => setOpen("audience"), selected: open === "audience" },
          { label: "Sent", icon: "send", value: c.metricsUnavailable ? undefined : c.contacted, hint: c.dailyPace ? `Up to ${c.dailyPace} a day` : c.status === "paused" ? "Paused" : "All time", select: () => setOpen("sending"), selected: open === "sending" },
          { label: "Replies", icon: "reply", value: c.metricsUnavailable ? undefined : c.replies, hint: c.metricsUnavailable ? "Unavailable" : rate, select: () => setOpen("replies"), selected: open === "replies" },
          { label: "Interested", icon: "leads", value: c.metricsUnavailable ? undefined : c.interested, hint: "See who", select: () => setOpen("activity"), selected: open === "activity" },
        ]} />}
        <nav className={t.strip} aria-label="Campaign details">
          {nodes.map((n) => (
            <button type="button" key={n.id} className={t.tab} title={n.hint} aria-pressed={open === n.id} aria-controls="node-panel" onClick={() => setOpen(n.id)}>{n.name}</button>
          ))}
        </nav>
        <section id="node-panel" aria-label="Selected campaign details" className={open === "activity" ? s.open : s.panel}>
        {open === "activity" && (
          <CampaignActivity loading={inbox.loading && !inbox.data} error={inbox.error} replies={answered} status={c.status} />
        )}

        {open === "brief" && (
          <>
            <div><h2 className={s.panelTitle}>Target audience</h2></div>
            {server?.brief && <p className={s.original}>{server.brief}</p>}
            {p ? (
              <div className={s.kv}>
                <div className={s.kvRow}><span>Roles</span><div className={s.tags}>{p.targetTitles.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Industries</span><div className={s.tags}>{p.targetIndustries.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Where</span><div className={s.tags}>{p.locations.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Company size</span><span>{p.companySize ?? "Any"}</span></div>
                <div className={s.kvRow}><span>Offer</span><span>{p.offer || "Not added"}</span></div>
              </div>
            ) : !server?.brief && <p className={s.note}>No original brief was saved with this campaign.</p>}
            {server?.approvedAt && (
              <section className={s.record} aria-label="Campaign record">
                <div><small>Approved</small>{new Date(server.approvedAt).toLocaleString()}</div>
                <div><small>Current mode</small>{server.autopilot ? "Autopilot" : "Manual review"}</div>
                <div><small>Daily pace</small>{server.dailyPace ? server.dailyPace + " emails" : "Unset"}</div>
                <div><small>Last sync</small>{server.syncedAt ? new Date(server.syncedAt).toLocaleString() : "Pending"}</div>
                {server.brief && project?.id === server.projectId && account.email && (
                  <button className="btn btn-ghost btn-sm" onClick={() => {
                    handOffBrief(server.brief!, account.email, project?.id ?? "");
                    router.push("/app/new?from=reuse");
                  }}>Reuse brief</button>
                )}
              </section>
            )}
          </>
        )}

        {open === "audience" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
              <div><h2 className={s.panelTitle}>{volume == null ? "Audience" : `${volume.toLocaleString()} people found`}</h2></div>
              {people.length > 0 && <button className="btn btn-ghost btn-sm" onClick={exportPeople}><Icon name="export" size="sm" /> CSV</button>}
            </div>
            {people.length > 0 ? (
              <div className={s.list}>
                {people.map((x, i) => (
                  <div key={i} className={s.row}>
                    <span className={s.avatar}>{initials(x.name)}</span>
                    <div className={s.rowMeta}><div style={{ fontWeight: 500 }}>{x.name}</div><div>{[x.title, x.company].filter(Boolean).join(" · ")}</div></div>
                    {local?.demo ? <span className="badge">Sample</span> : <span className="badge badge-signal">Queued</span>}
                  </div>
                ))}
              </div>
            ) : answered.length > 0 ? (<>
              <p className={s.note}>The {answered.length} {answered.length === 1 ? "person" : "people"} who answered so far.</p>
              <div className={s.list}>
                {answered.map((r) => (
                  <div key={r.id} className={s.row}>
                    <span className={s.avatar}>{r.locked ? <Icon name="lock" size="xs" /> : initials(r.name)}</span>
                    <div className={s.rowMeta}><div style={{ fontWeight: 500 }}>{r.locked ? r.card?.who ?? "Locked reply" : r.name}</div><div>{r.locked ? r.card?.facts[0] ?? r.teaser : [r.title, r.company].filter(Boolean).join(" · ")}</div></div>
                    <span className="badge">{stageLabel(stageOf(r), kind)}</span>
                  </div>
                ))}
              </div>
            </>) : <p className={s.note}>{c.status === "review" ? "The people and first emails are above." : <>People show up here as they answer. <button type="button" className="link" onClick={() => setOpen("activity")}>Open Activity</button></>}</p>}
            {locked > 0 && (
              <div className={`${s.list} ${s.lockedList}`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <div key={i} className={s.row}>
                    <span className={s.avatar} />
                    <div className={s.rowMeta} style={{ display: "grid", gap: 6 }}><span className={s.skel} style={{ width: `${50 + i * 7}%` }} /><span className={s.skel} style={{ width: `${30 + i * 5}%` }} /></div>
                  </div>
                ))}
                <div className={s.lockedOverlay}>
                  <Icon name="lock" size="lg" />
                  <strong>{locked} more people, waiting</strong>
                  <p>They fit your brief. Upgrade and they get the same emails.</p>
                  <button className="btn btn-signal btn-sm" onClick={unlock}>Unlock {locked}</button>
                </div>
              </div>
            )}
          </>
        )}

        {open === "emails" && (
          <>
            <div><h2 className={s.panelTitle}>The sequence</h2></div>
            {p ? (
              <>
                <div className={s.seq}>{p.emailPlan.map((e, i) => <div key={i} className={s.seqRow}><span className={s.seqDay}>Day {e.day}</span><span><MailText text={e.angle} /></span></div>)}</div>
                {p.sampleFirstEmail && <div className={s.mail}><div className={s.mailHead}><MailText text={p.sampleFirstEmail.subject} /></div><div className={s.mailBody}><MailText text={p.sampleFirstEmail.body} /></div></div>}
                <p className={s.note}>Changed for each person. A reply stops the follow-ups.</p>
              </>
            ) : <p className={s.note}>Each one is written for one person. A reply stops the follow-ups.</p>}
            <CopyEditor id={id} />
          </>
        )}

        {open === "sending" && (
          <>
            <div><h2 className={s.panelTitle}>{sent} emails sent</h2></div>
            <div className={s.kv}>
              <div className={s.kvRow}><span>Plan</span><span style={{ textTransform: "capitalize" }}>{account.plan}</span></div>
              <div className={s.kvRow}><span>Daily limit</span><span>{c.dailyPace ? `Up to ${c.dailyPace} emails` : c.dailyBudgetUsd != null ? `$${c.dailyBudgetUsd}` : "Not set"}</span></div>
              <div className={s.kvRow}><span>Status</span><StatusBadge automatic={c.autopilot} status={c.status} /></div>
            </div>
            <p className={s.note}>A few at a time, in work hours, in each person’s time zone.</p>
            {locked > 0 && <button className="btn btn-ask" onClick={unlock}><Icon name="lock" size="sm" /> Send to the other {locked}</button>}
          </>
        )}

        {open === "replies" && (
          <>
            <div><h2 className={s.panelTitle}>{c.metricsUnavailable ? "Replies unavailable" : `${c.replies} replies · ${c.interested} interested`}</h2></div>
            <StepPerformanceTable id={id} />
            <p className={s.note}>{c.metricsUnavailable ? "Refresh to check for new replies." : c.replies ? "They’re sorted in your inbox, with answers drafted." : "Replies land here."}</p>
            <Link href="/app/inbox" className="btn btn-primary btn-sm" style={{ justifySelf: "start" }}><Icon name="reply" size="sm" /> Open inbox</Link>
          </>
        )}
        </section>
      </div>
    </div>
  );
}
