"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon, IconTile } from "@/components/Icon";
import { Skeleton, Tag, ui, useToast } from "@/components/ui/kit";
import { useProfile, type Profile } from "@/components/app/useProfile";
import s from "@/components/app/app.module.css";

export default function SettingsPage() {
  const { profile, save } = useProfile();
  const [form, setForm] = useState<Profile>(profile);
  const toast = useToast();
  const dirty = JSON.stringify(form) !== JSON.stringify(profile);

  useEffect(() => setForm(profile), [profile]);

  // The campaigns endpoint reports demo: true until a sending provider is configured.
  const [sending, setSending] = useState<boolean | null>(null);
  useEffect(() => {
    fetch("/api/campaigns").then((r) => r.json()).then((j) => setSending(j?.demo === false)).catch(() => setSending(false));
  }, []);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => { setForm((f) => ({ ...f, [k]: v })); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const maxBudget = Math.min(100, Math.max(1, form.maxBudget));
    save({ ...form, maxBudget, defaultBudget: Math.min(maxBudget, Math.max(1, form.defaultBudget)) });
    toast({ tone: "ok", title: "Settings saved", body: "The agent uses these from the next draft." });
  }

  return (
    <div className={s.page}>
      <div className={s.pageHead}>
        <div>
          <h1 className={s.pageTitle}>Settings</h1>
          <p className={s.pageSub}>The agent uses this to write in your voice and stay within your limits.</p>
        </div>
      </div>

      <form className={s.settingsGrid} onSubmit={submit}>
        <section className={`card ${s.settingsCard}`}>
          <div><h3>You & your company</h3><p>Who the emails come from.</p></div>
          <div className={s.settingsFields}>
            <label className="field"><span className="label">Your name</span><input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Jane Doe" /></label>
            <label className="field"><span className="label">Company</span><input className="input" value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Acme Inc." /></label>
            <label className="field"><span className="label">Website</span><input className="input" value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://acme.com" /></label>
          </div>
        </section>

        <section className={`card ${s.settingsCard}`}>
          <div><h3>What you offer</h3><p>A few sentences the agent can rely on. Include proof points.</p></div>
          <div className={s.settingsFields}>
            <label className="field"><span className="label">Offer</span><textarea className="textarea" value={form.offer} onChange={(e) => set("offer", e.target.value)} placeholder="We help… Our customers include… We've raised…" /></label>
            <label className="field"><span className="label">Email signature</span><textarea className="textarea" style={{ minHeight: 72 }} value={form.signature} onChange={(e) => set("signature", e.target.value)} placeholder={"Jane Doe\nCEO, Acme"} /></label>
          </div>
        </section>

        <section className={`card ${s.settingsCard}`}>
          <div><h3>Budget limits</h3><p>The agent never proposes more than your maximum. Each campaign’s budget is still yours to approve.</p></div>
          <div className={s.settingsFields} style={{ gridTemplateColumns: "1fr 1fr" }}>
            <label className="field"><span className="label">Default $ / day</span><input className="input" type="number" min={1} max={100} value={form.defaultBudget} onChange={(e) => set("defaultBudget", Number(e.target.value))} /></label>
            <label className="field"><span className="label">Maximum $ / day</span><input className="input" type="number" min={1} max={100} value={form.maxBudget} onChange={(e) => set("maxBudget", Number(e.target.value))} /></label>
          </div>
        </section>

        <section id="sending" className={`card ${s.settingsCard}`}>
          <div><h3>Sending provider</h3><p>Where your emails actually go out from.</p></div>
          <div className={s.settingsFields}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <IconTile name="send" />
                <div>
                  <strong style={{ fontWeight: 500 }}>Outbound email</strong>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {sending === null ? "Checking…" : sending ? "Connected. Approved campaigns send for real." : "Not connected yet. Campaigns run in demo mode and nothing is sent."}
                  </div>
                </div>
              </div>
              {sending === null ? <Skeleton w={84} h={20} r={6} /> : <Tag tone={sending ? "ok" : "warn"}>{sending ? "Connected" : "Demo mode"}</Tag>}
            </div>
            {sending === false && (
              <p className="field-help"><Icon name="info" size="sm" />During the preview the FreshLien team connects sending for each workspace. <a className="link" href="mailto:hello@freshlien.com?subject=Connect%20sending">Ask to be connected</a></p>
            )}
          </div>
        </section>

        <section className={`card ${s.settingsCard}`}>
          <div><h3>Plan & billing</h3><p>Your subscription and sending spend.</p></div>
          <div className={s.settingsFields}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <div><strong style={{ fontWeight: 500 }}>Plan & usage</strong><div className="muted" style={{ fontSize: 13 }}>See your plan, emails used and people waiting.</div></div>
              <Link href="/app/billing" className="btn btn-ghost btn-sm">Open billing</Link>
            </div>
          </div>
        </section>

        {dirty && (
          <div className={ui.saveBar} role="region" aria-label="Unsaved changes">
            <span><Icon name="unsaved" size="sm" style={{ color: "var(--warn)" }} /> Unsaved changes</span>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="btn btn-quiet btn-sm" onClick={() => setForm(profile)}>Discard</button>
              <button className="btn btn-primary btn-sm" type="submit">Save changes</button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
