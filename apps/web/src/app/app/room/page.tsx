"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Brand } from "@/components/ui/Brand";
import { ArrowUpRight, Check, Copy, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { useProfile } from "@/components/app/useProfile";
import { useWorkspace } from "@/lib/workspace";
import a from "@/components/app/app.module.css";
import s from "./room.module.css";

export default function DealRoomBuilder() {
  const ws = useWorkspace();
  const { profile } = useProfile();
  const latest = ws.boards[0]?.asset;
  const [company, setCompany] = useState("");
  const [oneLiner, setOneLiner] = useState("");
  const [claims, setClaims] = useState("");
  const [stripeKey, setStripeKey] = useState("");
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ws.ready) return;
    setCompany((c) => c || latest?.company || profile.company || "");
    setOneLiner((o) => o || latest?.oneLiner || "");
    setClaims((c) => c || (latest?.claims ?? []).join("\n"));
  }, [ws.ready, latest, profile.company]);

  async function seal(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, oneLiner, claims: claims.split("\n"), stripeKey: stripeKey || undefined, githubRepo: repo || undefined }),
      });
      const json = await res.json() as { path?: string; issuedAt?: string; sources?: string[]; error?: string };
      if (!res.ok || !json.path) throw new Error(json.error ?? "Couldn't verify.");
      ws.setRoom({ url: `${window.location.origin}${json.path}`, issuedAt: json.issuedAt!, sources: json.sources ?? [] });
      setStripeKey(""); // used once, never kept
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const age = ws.room ? Math.floor((Date.now() - Date.parse(ws.room.issuedAt)) / 86400_000) : 0;

  return (
    <div className={a.page}>
      <div className={a.pageHead}>
        <div>
          <h1 className={a.pageTitle}>Deal Room <em>— proof, not claims</em></h1>
          <p className={a.pageSub}>Read your real numbers from Stripe and GitHub, seal them, and link the room in every first email. Readers see a verified badge, not a promise.</p>
        </div>
        <Link href="/room/demo" target="_blank" className="btn btn-ghost btn-sm">See a sample room <ArrowUpRight size={13} /></Link>
      </div>

      {ws.room && (
        <section className={`${s.current} ${age > 30 ? s.stale : ""}`}>
          <div className={s.curTop}>
            {age > 30 ? <span className="badge badge-amber"><ShieldAlert size={12} /> {age} days old — re-verify</span> : <span className="badge badge-green"><ShieldCheck size={12} /> Sealed · {ws.room.sources.join(" + ")}</span>}
            <span className="num muted" style={{ fontSize: 12 }}>{ws.room.issuedAt.replace("T", " ").slice(0, 16)} UTC</span>
          </div>
          <div className={s.link}>
            <code>{ws.room.url}</code>
            <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(ws.room!.url); setCopied(true); setTimeout(() => setCopied(false), 1400); }}>
              {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
            </button>
            <a className="btn btn-primary btn-sm" href={ws.room.url} target="_blank" rel="noreferrer">Open <ArrowUpRight size={13} /></a>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>New dossiers and every stamped batch include this link. Re-verify to refresh the numbers — the link changes each time.</p>
        </section>
      )}

      <form className={s.form} onSubmit={seal}>
        <div className={s.group}>
          <h2>The company</h2>
          <label className="field"><span className="label">Name</span><input className="input" value={company} onChange={(e) => setCompany(e.target.value)} required maxLength={80} /></label>
          <label className="field"><span className="label">One line</span><input className="input" value={oneLiner} onChange={(e) => setOneLiner(e.target.value)} maxLength={160} placeholder="Pricing software for independent landlords" /></label>
          <label className="field">
            <span className="label">Your claims, one per line</span>
            <textarea className="textarea" value={claims} onChange={(e) => setClaims(e.target.value)} placeholder={"Growing 30% month over month\n40 paying customers"} />
            <span className={s.help}>Shown separately as “Stated by the founder — not verified”, so readers can compare them with the sealed numbers.</span>
          </label>
        </div>

        <div className={s.group}>
          <h2>Sources</h2>
          <label className="field">
            <span className="label" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Brand id="stripe" size={14} /> Stripe restricted key</span>
            <input className="input num" type="password" autoComplete="off" spellCheck={false} value={stripeKey} onChange={(e) => setStripeKey(e.target.value)} placeholder="rk_live_…" />
            <span className={s.help}>Stripe → Developers → API keys → <b>Create restricted key</b> → Invoices: <b>Read</b>, everything else None. Used for this one read, never stored.</span>
          </label>
          <label className="field">
            <span className="label" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Brand id="github" size={14} /> GitHub repo <span className="muted">(public)</span></span>
            <input className="input num" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/repo" spellCheck={false} />
          </label>
          <div className={s.actions}>
            <button className="btn btn-primary" disabled={busy || !company.trim() || (!stripeKey.trim() && !repo.trim())}>
              {busy ? <><Loader2 size={14} className="spin" /> Reading sources…</> : <><ShieldCheck size={14} /> Verify & seal</>}
            </button>
            {err && <span className={s.err} role="alert">{err}</span>}
          </div>
        </div>
      </form>
    </div>
  );
}
