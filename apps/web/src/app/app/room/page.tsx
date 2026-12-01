"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Brand } from "@/components/ui/Brand";
import { Icon, IconTile } from "@/components/Icon";
import { InlineError } from "@/components/ui/kit";
import { Tooltip } from "@/components/ui/Tooltip";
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
  const [done, setDone] = useState(0); // steps checked off after a successful seal
  const [keyTouched, setKeyTouched] = useState(false);

  // Inline checks: a restricted key, never a secret key; a public owner/repo.
  const key = stripeKey.trim();
  const keyError = !key ? "" : /^sk_/.test(key) ? "That’s a secret key. Use a restricted key (rk_live_ or rk_test_) with Invoices: Read only."
    : !/^rk_(live|test)_[A-Za-z0-9]{10,}$/.test(key) ? "Restricted keys start with rk_live_ or rk_test_." : "";
  const repoT = repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
  const repoError = repoT && !/^[\w.-]+\/[\w.-]+$/.test(repoT) ? "Use the owner/repo form, for example acme/app." : "";
  const valid = Boolean(company.trim()) && (Boolean(key) || Boolean(repoT)) && !keyError && !repoError;
  const steps = [
    ...(key ? [{ id: "stripe", label: "Reading Stripe invoices" }] : []),
    ...(repoT ? [{ id: "github", label: "Reading GitHub activity" }] : []),
    { id: "seal", label: "Sealing the numbers" },
  ];

  useEffect(() => {
    if (!ws.ready) return;
    setCompany((c) => c || latest?.company || profile.company || "");
    setOneLiner((o) => o || latest?.oneLiner || "");
    setClaims((c) => c || (latest?.claims ?? []).join("\n"));
  }, [ws.ready, latest, profile.company]);

  async function seal(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) { setKeyTouched(true); return; }
    setBusy(true); setErr(""); setDone(0);
    try {
      const res = await fetch("/api/room", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company, oneLiner, claims: claims.split("\n"), stripeKey: key || undefined, githubRepo: repoT || undefined }),
      });
      const json = await res.json() as { path?: string; issuedAt?: string; sources?: string[]; error?: string };
      if (!res.ok || !json.path) throw new Error(json.error ?? "Couldn't verify.");
      // Check the steps off in order, then show the sealed room.
      for (let n = 1; n <= steps.length; n++) { setDone(n); await new Promise((r) => setTimeout(r, 160)); }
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
        <Link href="/room/demo" target="_blank" className="btn btn-ghost btn-sm">See a sample room <Icon name="arrow-up-right" size="sm" /></Link>
      </div>

      {ws.room && (
        <section className={`${s.current} ${age > 30 ? s.stale : ""}`}>
          <div className={s.curTop}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <IconTile name={age > 30 ? "shield-alert" : "sealed"} tone={age > 30 ? "ink" : "solid"} />
              {age > 30 ? <span className="tag tag-warn"><i />{age} days old · re-verify</span> : <span className="tag tag-ok"><i />Sealed · {ws.room.sources.join(" + ")}</span>}
            </span>
            <span className="num muted" style={{ fontSize: 12 }}>{ws.room.issuedAt.replace("T", " ").slice(0, 16)} UTC</span>
          </div>
          <div className={s.link}>
            <code>{ws.room.url}</code>
            <Tooltip label={copied ? "Copied" : "Copy link"}>
              <button className="btn btn-ghost btn-sm btn-icon" aria-label={copied ? "Copied" : "Copy room link"} onClick={() => { navigator.clipboard?.writeText(ws.room!.url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
                <Icon name={copied ? "check" : "copy"} size="sm" />
              </button>
            </Tooltip>
            <a className="btn btn-primary btn-sm" href={ws.room.url} target="_blank" rel="noreferrer">Open <Icon name="arrow-up-right" size="sm" /></a>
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
            <span className="label" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Brand id="stripe" size={14} title="" /> Stripe restricted key</span>
            <span className="input-wrap">
              <Icon name="lock" size="sm" />
              <input className="input num" type="password" autoComplete="off" spellCheck={false} value={stripeKey} placeholder="rk_live_…"
                onChange={(e) => setStripeKey(e.target.value)} onBlur={() => setKeyTouched(true)}
                aria-invalid={(keyTouched && !!keyError) || undefined} aria-describedby="stripe-help" />
            </span>
            {keyTouched && keyError
              ? <span className="field-error" id="stripe-help"><Icon name="alert" size="sm" />{keyError}</span>
              : <span className="field-help" id="stripe-help"><Icon name="shield" size="sm" /><span><b style={{ color: "var(--fg-2)", fontWeight: 500 }}>Read-only. Used once, never stored.</b> Stripe → Developers → API keys → Create restricted key → Invoices: Read, everything else None.</span></span>}
          </label>
          <label className="field">
            <span className="label" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Brand id="github" size={14} title="" /> GitHub repo <span className="muted">(public)</span></span>
            <input className="input num" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="owner/repo" spellCheck={false} aria-invalid={!!repoError || undefined} aria-describedby="repo-help" />
            {repoError
              ? <span className="field-error" id="repo-help"><Icon name="alert" size="sm" />{repoError}</span>
              : <span className="field-help" id="repo-help">Commit activity from the last 12 weeks. Public repos only.</span>}
          </label>
          <div className={s.actions}>
            <button className="btn btn-primary" disabled={busy || !valid}>
              {busy ? <><Icon name="loader" size="md" className="spin" /> Verifying…</> : <><Icon name="sealed" size="md" /> Verify & seal</>}
            </button>
            {!valid && !busy && <span className="field-help">Add the company name and at least one source.</span>}
          </div>
          {(busy || done > 0) && (
            <ol className={s.steps} aria-live="polite">
              {steps.map((st, n) => {
                const ok = done > n;
                return (
                  <li key={st.id} data-done={ok}>
                    <span className={s.stepIcon}>{ok ? <Icon name="check" size="xs" /> : <Icon name="loader" size="xs" className="spin" />}</span>
                    {st.label}{ok ? "" : "…"}
                  </li>
                );
              })}
            </ol>
          )}
          {err && <InlineError title="Couldn’t verify">{err}</InlineError>}
        </div>
      </form>
    </div>
  );
}
