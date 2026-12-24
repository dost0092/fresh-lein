"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Tag, type TagTone } from "@/components/ui/kit";
import type { AdminCampaign } from "@/lib/admin";
import { providerBrief } from "@/lib/providerBrief";
import { overdue } from "@/lib/setup";
import a from "./admin.module.css";

const STATUS: Record<string, [TagTone, string]> = {
  proposed: ["warn", "New"], approved: ["neutral", "Setting up"], launching: ["neutral", "Launching"], review: ["neutral", "Reviewing people"],
  active: ["ok", "Live"], paused: ["neutral", "Paused"], stopped: ["neutral", "Stopped"], failed: ["danger", "Problem"],
};
const EXPLEE = "https://explee.com/";
const at = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "–");
/** For <input type="datetime-local">, in the reader's own zone. */
const local = (iso?: string) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };

/** Everything needed to set the campaign up by hand, in the order and the words Explee asks for it. */
function setupText(c: AdminCampaign) {
  const b = c.brief ?? {}, p = c.proposal;
  const line = (k: string, v?: string | number | null) => (v ? `${k}: ${v}` : "");
  const block = (title: string, ...lines: string[]) => { const has = lines.filter(Boolean); return has.length ? `${title}\n${has.join("\n")}` : ""; };
  const e = p && providerBrief({ ...p, problem: p.problem || b.problem }, { company: b.company, sender: b.sender, roomUrl: p.dealRoomUrl });
  return [
    block("CLIENT", line("Name", c.client.name), line("Email", c.client.email), line("Website", b.website), line("Goal", b.kind || c.goal)),
    e && block("PROJECT", line("Company", e.profile.company_name), line("Description", e.profile.description), line("Sender name", b.sender), line("Replies copied to", c.client.email), "Follow-ups: 3 emails in all, 4 days apart"),
    e && block("CAMPAIGN", line("Campaign name", e.campaign.name), line("What you offer", e.campaign.offer), line("Customer problem", e.campaign.customer_problem), line("Target role", e.campaign.target_role),
      line("Target geography", e.campaign.target_geography), line("Target company size", e.campaign.target_company_size ?? "Any"), line("Good fit", e.campaign.positive_criteria.join("; ")), line("Not a fit", e.campaign.negative_criteria.join("; ")),
      line("Example clients", e.campaign.example_clients.join(", ")), line("Emails a day", c.daily_pace), line("Approve people first", c.autopilot ? "" : "yes, the client wants to see them")),
    e && block("FIRST EMAIL INSTRUCTIONS", e.writing.instructions),
    e && block("FOLLOW-UP INSTRUCTIONS", e.writing.followup_instructions),
    block("IN THE CLIENT’S WORDS", b.text ?? ""),
  ].filter(Boolean).join("\n\n");
}

export function AdminCampaignCard({ c, act, sending }: { c: AdminCampaign; act: (body: Record<string, unknown>) => Promise<boolean>; sending: boolean }) {
  const [open, setOpen] = useState(false);
  const card = useRef<HTMLElement>(null);
  // The alert email links straight to its campaign.
  useEffect(() => {
    if (window.location.hash !== `#campaign-${c.id}`) return;
    setOpen(true);
    card.current?.scrollIntoView({ block: "start" });
  }, [c.id]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [f, setF] = useState({ providerId: c.provider_campaign_id ?? "", note: c.brief?.note ?? "", dueAt: local(c.brief?.dueAt), sent: String(c.emails_sent), replies: String(c.replies), hot: String(c.hot), people: String(c.volume) });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const [tone, label] = STATUS[c.status] ?? ["neutral", c.status];
  const waiting = ["proposed", "approved", "failed"].includes(c.status);
  const late = waiting && overdue(c.brief?.dueAt);
  const synced = sending && Boolean(c.provider_campaign_id);
  const save = async (patch: Record<string, unknown>) => { setBusy(true); await act({ action: "campaign", id: c.id, patch }); setBusy(false); };
  const status = (s: string) => save({ status: s, ...(f.providerId.trim() !== (c.provider_campaign_id ?? "") ? { providerId: f.providerId } : {}) });
  const first = c.client.name.split(" ")[0] || "there";
  const mail = `mailto:${encodeURIComponent(c.client.email)}?subject=${encodeURIComponent(c.status === "active" ? `Your campaign is live: ${c.name}` : `About your campaign: ${c.name}`)}&body=${encodeURIComponent(c.status === "active"
    ? `Hi ${first},\n\nYour campaign “${c.name}” is set up and running. You can follow it here:\nhttps://www.freshlien.com/app/campaigns/${c.id}\n\nReplies show up in your FreshLien workspace.` : `Hi ${first},\n\n`)}`;

  return (
    <article ref={card} id={`campaign-${c.id}`} className={a.card} style={{ scrollMarginTop: 80 }} data-open={open || undefined}>
      <button type="button" className={a.head} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className={a.main}><b>{c.name}</b><small>{c.client.name ? `${c.client.name} · ` : ""}{c.client.email}</small></span>
        <span className={a.meta}>
          {c.brief?.ask && <Tag tone="danger">Client asks to {c.brief.ask}</Tag>}
          {late && <Tag tone="danger">Late</Tag>}
          <Tag tone={tone} live={c.status === "active"}>{label}</Tag>
          <small>{waiting ? `Due ${at(c.brief?.dueAt)}` : `${c.emails_sent.toLocaleString()} sent · ${c.replies} replies`}</small>
          <Icon name="chevron-down" size="sm" className={a.chev} />
        </span>
      </button>
      {open && <div className={a.body}>
        <section className={a.brief} aria-label="What the client asked for">
          <div className={a.row}><h3>What to set up</h3>
            <button className="btn btn-ghost btn-xs" onClick={async () => { try { await navigator.clipboard.writeText(setupText(c)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the text is selectable below */ } }}><Icon name={copied ? "check" : "copy"} size="xs" />{copied ? "Copied" : "Copy all"}</button>
          </div>
          <pre>{setupText(c)}</pre>
          <small>Submitted {at(c.brief?.submittedAt ?? c.created_at)}. The client has {c.client.balance.toLocaleString()} emails left.</small>
        </section>

        <section className={a.controls} aria-label="Set up and update">
          <h3>1. Set it up</h3>
          <div className={a.buttons}>
            {c.status === "proposed" && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => status("approved")}>I’m setting it up</button>}
            {sending && waiting && !c.provider_campaign_id && (confirm
              ? <button className="btn btn-ask btn-sm" disabled={busy} onClick={async () => { setBusy(true); await act({ action: "launch", id: c.id }); setBusy(false); setConfirm(false); }}>{busy ? "Starting, up to 2 minutes…" : "Yes, start sending in Explee"}</button>
              : <button className="btn btn-ask btn-sm" disabled={busy} onClick={() => setConfirm(true)}>Launch in Explee</button>)}
            <a className="btn btn-ghost btn-sm" href={EXPLEE} target="_blank" rel="noreferrer">Open Explee<Icon name="link" size="xs" /></a>
          </div>
          <form className={a.line} onSubmit={(e) => { e.preventDefault(); void save({ providerId: f.providerId }); }}>
            <label>Explee campaign number<input className="input" value={f.providerId} onChange={set("providerId")} placeholder="Optional, e.g. 48213" /></label>
            <button className="btn btn-ghost btn-sm" disabled={busy || f.providerId.trim() === (c.provider_campaign_id ?? "")}>Link</button>
          </form>

          <h3>2. Tell the client where it stands</h3>
          <div className={a.buttons}>
            {c.status !== "active" && <button className="btn btn-signal btn-sm" disabled={busy} onClick={() => status("active")}>Mark as live</button>}
            {c.status === "active" && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => status("paused")}>Mark as paused</button>}
            {!["stopped", "proposed"].includes(c.status) && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => status("stopped")}>Mark as stopped</button>}
            {waiting && c.status !== "failed" && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => status("failed")}>There’s a problem</button>}
            <a className="btn btn-ghost btn-sm" href={mail}><Icon name="send" size="xs" />Email client</a>
          </div>
          <form className={a.line} onSubmit={(e) => { e.preventDefault(); void save({ note: f.note }); }}>
            <label>Message on their campaign page<textarea className="textarea" style={{ minHeight: 76 }} rows={3} maxLength={1000} value={f.note} onChange={set("note")} placeholder="They can read this. For example: your list is ready, first emails go out tomorrow." /></label>
            <button className="btn btn-ghost btn-sm" disabled={busy || f.note.trim() === (c.brief?.note ?? "")}>Save</button>
          </form>
          {waiting && <form className={a.line} onSubmit={(e) => { e.preventDefault(); void save({ dueAt: new Date(f.dueAt).toISOString() }); }}>
            <label>Ready by<input className="input" type="datetime-local" value={f.dueAt} onChange={set("dueAt")} /></label>
            <button className="btn btn-ghost btn-sm" disabled={busy || !f.dueAt || f.dueAt === local(c.brief?.dueAt)}>Save</button>
          </form>}

          <h3>3. Results</h3>
          {synced ? <p className={a.hint}>Synced from Explee. Last update {at(c.synced_at)}.</p> : <>
            <form className={a.nums} onSubmit={(e) => { e.preventDefault(); void save({ people: Number(f.people), sent: Number(f.sent), replies: Number(f.replies), hot: Number(f.hot) }); }}>
              {([["people", "People found"], ["sent", "Emails sent"], ["replies", "Replies"], ["hot", "Interested"]] as const).map(([k, l]) => <label key={k}>{l}<input className="input" type="number" min={0} step={1} required value={f[k]} onChange={set(k)} /></label>)}
              <button className="btn btn-ghost btn-sm" disabled={busy}>Save numbers</button>
            </form>
            <p className={a.hint}>Type the totals from Explee. New sent emails are taken from the client’s balance and can’t be lowered later.</p>
          </>}
        </section>
      </div>}
    </article>
  );
}
