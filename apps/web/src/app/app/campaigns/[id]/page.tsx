"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState } from "react";
import { Icon } from "@/components/Icon";
import { useUpgrade } from "@/components/app/Upgrade";
import { ReviewPanel } from "@/components/app/ReviewPanel";
import { CopyEditor, StepPerformanceTable } from "@/components/app/CampaignInsights";
import { DemoBanner, StatusBadge, downloadFile, pct, toCsv, useSourced } from "@/components/app/ui";
import { useAccount } from "@/components/app/useAccount";
import { handOffBrief } from "@/lib/brief";
import { useWorkspace } from "@/lib/workspace";
import type { Campaign } from "@/lib/types";
import s from "@/components/app/canvas.module.css";
import a from "@/components/app/app.module.css";

type NodeId = "brief" | "audience" | "emails" | "sending" | "replies";
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

type SendLine = { state: string; tone: "ok" | "wait" | "stop"; text: string; sendingNow: boolean };

/** One sentence on whether this campaign is sending right now, and why not when it isn't. */
function SendingNow({ id }: { id: string }) {
  const line = useSourced<SendLine | null>(`/api/campaigns/${id}/status`);
  const d = line.data;
  if (!d) return null;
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
  const [open, setOpen] = useState<NodeId>("audience");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [confirmArchive, setConfirmArchive] = useState(false);
  const router = useRouter();

  const local = ws.campaigns.find((c) => c.id === id);
  const server = remote.data?.find((c) => c.id === id);
  const c = local ? { ...local, ...(server ?? {}) } : server;

  if (!ws.ready || (remote.loading && !local)) return <div className={s.missing}><span className="spin" style={{ width: 16, height: 16, border: "2px solid var(--line-2)", borderTopColor: "var(--signal)", borderRadius: "50%" }} /></div>;
  if (!c) {
    return (
      <div className={s.missing}>
        <h2 style={{ margin: 0, letterSpacing: "-0.04em" }}>Campaign not found</h2>
        <p className="muted" style={{ margin: 0 }}>It may have been launched from another browser.</p>
        <Link href="/app/campaigns" className="btn btn-ghost btn-sm"><Icon name="arrow-left" size="sm" /> All campaigns</Link>
      </div>
    );
  }

  const p = local?.proposal;
  const volume = local?.volume ?? c.contacted;
  const sending = local?.sending ?? c.contacted;
  const locked = local?.locked ?? 0;
  const people = local?.people ?? [];

  async function toggle() {
    const action = c!.status === "paused" ? "resume" : "pause";
    setBusy(true); setNote("");
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't update.");
      ws.patchCampaign(id, { status: action === "pause" ? "paused" : "active" });
      remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, status: action === "pause" ? "paused" : "active" } : x)) ?? null);
      if (json.demo) setNote("Demo mode: the change is only shown here.");
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }

  async function setAutopilot(on: boolean) {
    setBusy(true); setNote("");
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: on ? "autopilot-on" : "autopilot-off" }) });
      if (!res.ok) throw new Error((await res.json()).error ?? "Couldn't update.");
      remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, autopilot: on } : x)) ?? null);
      setNote(on ? "Autopilot on: new leads are approved and emailed without waiting for you." : "Autopilot off: new leads wait for your review before they're emailed.");
    } catch (e) { setNote((e as Error).message); } finally { setBusy(false); }
  }

  async function archive() {
    if (!confirmArchive) { setConfirmArchive(true); window.setTimeout(() => setConfirmArchive(false), 4000); return; }
    setBusy(true); setNote("");
    try {
      const res = await fetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "archive" }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Couldn't archive.");
      ws.patchCampaign(id, { status: "stopped" });
      router.push("/app/campaigns");
    } catch (e) { setNote((e as Error).message); setBusy(false); }
  }

  function exportPeople() {
    downloadFile(`${c!.name.replace(/\W+/g, "-").toLowerCase()}-people.csv`,
      toCsv(["Name", "Title", "Company", "Location", "LinkedIn"], people.map((x) => [x.name, x.title, x.company, x.location, x.linkedin])));
  }

  const unlock = () => openUpgrade(`${locked} people in “${c!.name}” are found and waiting. Add emails to reach them too.`);

  const nodes: { id: NodeId; name: string; icon: React.ReactNode; value: string; hint: string }[] = [
    { id: "brief", name: "Brief", icon: <Icon name="target" size="sm" />, value: p ? p.goal[0].toUpperCase() + p.goal.slice(1) : "Outreach", hint: "What you asked for" },
    { id: "audience", name: "Audience", icon: <Icon name="people" size="sm" />, value: volume.toLocaleString(), hint: locked ? `${locked} locked` : "people found" },
    { id: "emails", name: "Emails", icon: <Icon name="mail" size="sm" />, value: String(p?.emailPlan.length ?? 3), hint: "step sequence" },
    { id: "sending", name: "Sending", icon: <Icon name="send" size="sm" />, value: `${c.contacted}/${sending}`, hint: c.status === "paused" ? "paused" : "emailed so far" },
    { id: "replies", name: "Replies", icon: <Icon name="reply" size="sm" />, value: String(c.replies), hint: `${pct(c.replies, c.contacted)} reply rate` },
  ];

  const cells = Math.min(volume, 200);
  const sendCells = Math.round((sending / Math.max(volume, 1)) * cells);
  const replyCells = Math.min(sendCells, Math.round((c.replies / Math.max(volume, 1)) * cells));

  return (
    <div className={s.wrap}>
      <section className={`${s.board} dots`}>
        <div className={s.head}>
          <div>
            <Link href="/app/campaigns" className="label-mono" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><Icon name="arrow-left" size="xs" /> Campaigns</Link>
            <h1 className={s.title}>{c.name}</h1>
            <p className={s.sub}>{p?.audienceSummary ?? "Replies land in your inbox."}</p>
            <SendingNow id={id} />
          </div>
          <div className={s.actions}>
            <StatusBadge status={c.status} />
            <label className="btn btn-ghost btn-sm" style={{ gap: 8 }} title="Autopilot approves new leads and keeps sending at your daily pace">
              <input type="checkbox" checked={c.autopilot !== false} disabled={busy} onChange={(e) => setAutopilot(e.target.checked)} /> Autopilot
            </label>
            {(c.status === "active" || c.status === "paused" || c.status === "launching") && (
              <button className="btn btn-ghost btn-sm" onClick={toggle} disabled={busy}>
                {c.status === "paused" ? <><Icon name="play" size="sm" /> Resume</> : <><Icon name="pause" size="sm" /> Pause</>}
              </button>
            )}
            <Link href="/app/report" className="btn btn-ghost btn-sm"><Icon name="file" size="sm" /> PDF</Link>
            <button className="btn btn-quiet btn-sm" onClick={archive} disabled={busy} aria-live="polite">
              <Icon name="archive" size="sm" />{confirmArchive ? "Click again to archive" : "Archive"}
            </button>
          </div>
        </div>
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
            {server.brief && <details><summary>Original brief</summary>{server.brief}</details>}
          </section>
        )}
        {local?.demo && <DemoBanner show />}
        {c.status === "review" && (
          <ReviewPanel id={id} onApproved={(demo) => {
            ws.patchCampaign(id, { status: "active" });
            remote.setData((l) => l?.map((x) => (x.id === id ? { ...x, status: "active" } : x)) ?? null);
            setNote(demo ? "Demo mode: approval is only shown here." : "Approved. The first emails go out within the day.");
          }} />
        )}
        {c.stopReason === "out_of_emails" && (
          <p className={s.note} style={{ marginBottom: 12 }}>
            Paused because your emails ran out. It starts again on its own when you <Link className="link" href="/app/billing#emails">add emails</Link>.
          </p>
        )}
        {note && <p className={s.note} style={{ marginBottom: 12 }}>{note}</p>}

        <div className={s.flow}>
          {nodes.map((n, i) => (
            <button key={n.id} className={`${s.node} ${open === n.id ? s.nodeOn : ""} fade-up`} style={{ animationDelay: `${i * 0.05}s` }} onClick={() => { setOpen(n.id); if (window.innerWidth < 1100) setTimeout(() => document.getElementById("node-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 30); }}>
              <div className={s.nodeTop}><span className={s.nodeIcon}>{n.icon}</span><span className={s.nodeStep}>0{i + 1}</span></div>
              <span className={s.nodeName}>{n.name}</span>
              <span className={s.nodeVal}>{n.value}</span>
              <span className={s.nodeHint}>{n.hint}</span>
            </button>
          ))}
        </div>

        <div className={s.strip}>
          <div className={s.stripTop}>
            <span>Every square is a person. <b>{sending}</b> emailed{locked ? <>, <b>{locked}</b> waiting</> : null}{c.replies ? <>, <b>{c.replies}</b> replied</> : null}.</span>
            {locked > 0 && <button className="btn btn-signal btn-sm" onClick={unlock}><Icon name="lock" size="sm" /> Unlock {locked}</button>}
          </div>
          <div className={s.cells} aria-hidden="true">
            {Array.from({ length: cells }, (_, i) => (
              <span key={i} className={`${s.cell} ${i < replyCells ? s.cellReply : i < sendCells ? s.cellSend : ""}`} />
            ))}
          </div>
        </div>
      </section>

      <aside id="node-panel" className={s.panel} style={{ scrollMarginTop: 64 }}>
        {open === "brief" && (
          <>
            <div><span className="label-mono">01 · Brief</span><h2 className={s.panelTitle}>What your autopilot is going after</h2></div>
            {p ? (
              <div className={s.kv}>
                <div className={s.kvRow}><span>Roles</span><div className={s.tags}>{p.targetTitles.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Industries</span><div className={s.tags}>{p.targetIndustries.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Where</span><div className={s.tags}>{p.locations.map((t) => <span key={t} className={s.tag}>{t}</span>)}</div></div>
                <div className={s.kvRow}><span>Company size</span><span>{p.companySize ?? "Any"}</span></div>
                <div className={s.kvRow}><span>Budget</span><span>${c.dailyBudgetUsd}/day</span></div>
              </div>
            ) : <p className={s.note}>This campaign was created outside this browser, so its brief isn’t stored here.</p>}
          </>
        )}

        {open === "audience" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
              <div><span className="label-mono">02 · Audience</span><h2 className={s.panelTitle}>{volume.toLocaleString()} people found</h2></div>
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
            ) : <p className={s.note}>Your autopilot picks the best {sending} matches when sending starts.</p>}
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
                  <p>They match your brief. Upgrade and your autopilot emails them on the same sequence.</p>
                  <button className="btn btn-signal btn-sm" onClick={unlock}>Unlock {locked}</button>
                </div>
              </div>
            )}
          </>
        )}

        {open === "emails" && (
          <>
            <div><span className="label-mono">03 · Emails</span><h2 className={s.panelTitle}>The sequence</h2></div>
            {p ? (
              <>
                <div className={s.seq}>{p.emailPlan.map((e, i) => <div key={i} className={s.seqRow}><span className={s.seqDay}>Day {e.day}</span><span>{e.angle}</span></div>)}</div>
                {p.sampleFirstEmail && <div className={s.mail}><div className={s.mailHead}>{p.sampleFirstEmail.subject}</div><div className={s.mailBody}>{p.sampleFirstEmail.body}</div></div>}
                <p className={s.note}>Each email is personalised per person. Follow-ups stop the moment someone replies.</p>
              </>
            ) : <p className={s.note}>Every email is written for the person it goes to. Follow-ups stop the moment someone replies.</p>}
            <CopyEditor id={id} />
          </>
        )}

        {open === "sending" && (
          <>
            <div><span className="label-mono">04 · Sending</span><h2 className={s.panelTitle}>{c.contacted} of {sending} emailed</h2></div>
            <div className={a.meter} style={{ height: 8 }}><span style={{ width: `${Math.min(100, (c.contacted / Math.max(sending, 1)) * 100)}%` }} /></div>
            <div className={s.kv}>
              <div className={s.kvRow}><span>Plan</span><span style={{ textTransform: "capitalize" }}>{ws.plan}</span></div>
              <div className={s.kvRow}><span>Daily budget</span><span>${c.dailyBudgetUsd ?? "—"}/day</span></div>
              <div className={s.kvRow}><span>Status</span><StatusBadge status={c.status} /></div>
            </div>
            <p className={s.note}>Emails go out gradually during working hours in each person’s time zone, a few at a time, the way a person would send them.</p>
            {locked > 0 && <button className="btn btn-signal" onClick={unlock}><Icon name="lock" size="sm" /> Send to the other {locked}</button>}
          </>
        )}

        {open === "replies" && (
          <>
            <div><span className="label-mono">05 · Replies</span><h2 className={s.panelTitle}>{c.replies} replies · {c.interested} interested</h2></div>
            <StepPerformanceTable id={id} />
            <p className={s.note}>{c.replies ? "Replies are sorted by intent in your inbox. Your autopilot drafts an answer; you press send." : "Nothing yet. Replies usually start 2–4 days after the first email."}</p>
            <Link href="/app/inbox" className="btn btn-primary btn-sm" style={{ justifySelf: "start" }}><Icon name="reply" size="sm" /> Open inbox</Link>
          </>
        )}
      </aside>
    </div>
  );
}
