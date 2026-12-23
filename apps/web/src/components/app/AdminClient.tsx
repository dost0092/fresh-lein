"use client";

import { Select } from "@/components/ui/Select";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Tag } from "@/components/ui/kit";
import { Person } from "@/components/ui/Identity";
import type { AdminClient } from "@/lib/admin";
import { PLAN_ORDER, PLANS, TOPUPS, type PlanId } from "@/lib/plans";
import a from "./admin.module.css";

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "never");
const wants = (r: NonNullable<AdminClient["request"]>) => (r.kind === "plan" ? `${PLANS[r.item as PlanId]?.name ?? r.item} plan` : `${TOPUPS.find((t) => t.id === r.item)?.emails.toLocaleString() ?? r.item} emails`);

export function AdminClientCard({ c, act }: { c: AdminClient; act: (body: Record<string, unknown>) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [emails, setEmails] = useState("");
  const [plan, setPlan] = useState<PlanId>(c.request?.kind === "plan" ? (c.request.item as PlanId) : c.plan);
  // One id per change, renewed after it lands: pressing twice can't add emails twice.
  const [ref, setRef] = useState(() => crypto.randomUUID());
  const [confirm, setConfirm] = useState(false);
  const [removing, setRemoving] = useState(false);
  const run = async (body: Record<string, unknown>) => { setBusy(true); const ok = await act(body); if (ok) setRef(crypto.randomUUID()); setBusy(false); return ok; };
  const patch = (p: Record<string, unknown>) => run({ action: "client", id: c.id, patch: { ref, ...p } });
  const pack = c.request?.kind === "topup" ? TOPUPS.find((t) => t.id === c.request?.item)?.emails : undefined;

  return (
    <article className={a.card} data-open={open || undefined}>
      <button type="button" className={a.head} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Person name={c.name || c.email} size={30} />
        <span className={a.main}><b>{c.name || c.email}</b><small>{[c.name && c.email, c.company].filter(Boolean).join(" · ") || `Joined ${day(c.createdAt)}`}</small></span>
        <span className={a.meta}>
          {c.request && <Tag tone="warn">Wants {wants(c.request)}</Tag>}
          {c.admin && <Tag tone="ok">Admin</Tag>}
          {c.access === "revoked" && <Tag tone="danger">No access</Tag>}
          <small>{PLANS[c.plan].name} · {c.balance.toLocaleString()} left · {c.campaigns} {c.campaigns === 1 ? "campaign" : "campaigns"}</small>
          <Icon name="chevron-down" size="sm" className={a.chev} />
        </span>
      </button>
      {open && <div className={a.client}>
        <p className={a.hint}>Joined {day(c.createdAt)} · last in {day(c.lastSignIn)} · {c.sent.toLocaleString()} emails sent{c.website ? ` · ${c.website}` : ""}</p>
        {c.request && <div className={a.line}><p className={a.ask}>Asked for the <b>{wants(c.request)}</b> on {day(c.request.at)}. Take payment first.</p>
          <button className="btn btn-signal btn-sm" disabled={busy} onClick={() => patch({ clearRequest: true, ...(c.request?.kind === "plan" ? { plan: c.request.item } : { emails: pack }) })}>Paid: add it</button>
          <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => patch({ clearRequest: true })}>Clear</button>
        </div>}
        <form className={a.line} onSubmit={async (e) => { e.preventDefault(); if (await patch({ emails: Number(emails) })) setEmails(""); }}>
          <label>Add emails<input className="input" type="number" step={1} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="500, or -50 to take away" /></label>
          <button className="btn btn-ghost btn-sm" disabled={busy || !Number(emails)}>Add</button>
        </form>
        <form className={a.line} onSubmit={(e) => { e.preventDefault(); void patch({ plan }); }}>
          <div>Plan<Select size="md" label="Plan" value={plan} onChange={(v) => setPlan(v as PlanId)} options={PLAN_ORDER.map((id) => [id, `${PLANS[id].name}${id === "free" ? "" : ` · adds ${PLANS[id].emails.toLocaleString()} emails`}`] as const)} /></div>
          <button className="btn btn-ghost btn-sm" disabled={busy || plan === c.plan}>Change plan</button>
        </form>
        <div className={a.buttons}>
          <a className="btn btn-ghost btn-sm" href={`mailto:${encodeURIComponent(c.email)}`}><Icon name="send" size="xs" />Email</a>
          {!c.admin && (c.access === "revoked"
            ? <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run({ action: "access", email: c.email, status: "approved" })}>Give access back</button>
            : confirm ? <button className="btn btn-outline btn-sm" disabled={busy} onClick={async () => { await run({ action: "access", email: c.email, status: "revoked" }); setConfirm(false); }}>Yes, remove access</button>
            : <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setConfirm(true)}>Remove access</button>)}
          {!c.admin && (removing
            ? <><button className="btn btn-outline btn-sm" disabled={busy} onClick={async () => { await run({ action: "delete-client", id: c.id, email: c.email }); setRemoving(false); }}>Yes, delete for good</button>
              <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setRemoving(false)}>Keep</button></>
            : <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => setRemoving(true)}>Delete account</button>)}
        </div>
      </div>}
    </article>
  );
}
