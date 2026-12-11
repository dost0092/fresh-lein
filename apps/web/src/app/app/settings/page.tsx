"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { Skeleton, Tag, ui, useToast } from "@/components/ui/kit";
import { CompanyLogo, Person, domainOf } from "@/components/ui/Identity";
import { useTheme } from "@/components/ThemeToggle";
import { useProfile, type Profile } from "@/components/app/useProfile";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { clearLocalAccount } from "@/lib/accountSync";
import { hasSupabase } from "@/lib/supabase/config";
import s from "@/components/app/settings.module.css";

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: "profile", label: "Profile", icon: "user" },
  { id: "company", label: "Company & offer", icon: "company" },
  { id: "project", label: "This project", icon: "folder" },
  { id: "appearance", label: "Appearance", icon: "sun" },
  { id: "sending", label: "Sending", icon: "send" },
  { id: "account", label: "Account", icon: "key" },
];

/** One setting: what it is and why on the left, the control on the right. */
function Row({ label, help, children, stack }: { label: string; help?: string; children: React.ReactNode; stack?: boolean }) {
  return (
    <div className={s.row} data-stack={stack || undefined}>
      <div className={s.rowText}><b>{label}</b>{help && <small>{help}</small>}</div>
      <div className={s.rowControl}>{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { profile, save } = useProfile();
  const [form, setForm] = useState<Profile>(profile);
  const toast = useToast();
  const { theme, set: setTheme } = useTheme();
  const dirty = JSON.stringify(form) !== JSON.stringify(profile);
  const [active, setActive] = useState("profile");

  useEffect(() => setForm(profile), [profile]);

  const { account, loaded, project, plan } = useAccount();
  const sending: boolean | null = loaded ? account.ready.sending : null;
  const [proj, setProj] = useState({ senderName: "", offer: "", website: "" });
  const [savingProj, setSavingProj] = useState(false);
  useEffect(() => { if (project) setProj({ senderName: project.senderName, offer: project.offer, website: project.website }); }, [project]);
  const projDirty = project ? proj.senderName !== project.senderName || proj.offer !== project.offer || proj.website !== project.website : false;

  // Highlight the section in view, like a document outline.
  useEffect(() => {
    const els = SECTIONS.map((x) => document.getElementById(x.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => {
      const top = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (top) setActive(top.target.id);
    }, { rootMargin: "-20% 0px -65% 0px" });
    els.forEach((el) => io.observe(el));
    // The last sections can't reach the top of the screen; at the bottom, the last one is current.
    const onScroll = () => { if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) setActive("account"); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { io.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, [project]);

  async function saveProject() {
    if (!project) return;
    setSavingProj(true);
    const r = await fetch("/api/projects", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: project.id, ...proj }) });
    setSavingProj(false);
    if (!r.ok) { toast({ tone: "danger", title: "Couldn't save the project" }); return; }
    refreshAccount();
    toast({ tone: "ok", title: "Project saved", body: "New emails in this project use it." });
  }

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => { setForm((f) => ({ ...f, [k]: v })); };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const maxBudget = Math.min(100, Math.max(1, form.maxBudget));
    save({ ...form, maxBudget, defaultBudget: Math.min(maxBudget, Math.max(1, form.defaultBudget)) });
    toast({ tone: "ok", title: "Settings saved", body: "Your autopilot uses these from the next email." });
  }

  const sections = SECTIONS.filter((x) => x.id !== "project" || project);

  return (
    <div className={s.page}>
      <header className={s.head}>
        <h1 className={s.title}>Settings</h1>
        <p className={s.sub}>Who your emails come from, what they offer, and how the app looks. Changes apply from the next email.</p>
      </header>

      <div className={s.layout}>
        <nav className={s.toc} aria-label="Settings sections">
          {sections.map((x) => (
            <a key={x.id} href={`#${x.id}`} className={s.tocLink} aria-current={active === x.id ? "true" : undefined} onClick={() => setActive(x.id)}>
              <Icon name={x.icon} size="sm" />{x.label}
            </a>
          ))}
        </nav>

        <form className={s.body} onSubmit={submit}>
          <section id="profile" className={s.section}>
            <h2>Profile</h2>
            <div className={s.card}>
              <div className={s.who}>
                <Person name={form.name || account.name || "You"} photo={account.avatar} size={48} />
                <span className={s.whoText}><b>{form.name || account.name || "Your name"}</b><small>{account.email || form.email || "Not signed in"}</small></span>
                <Tag tone={account.paid ? "ok" : "neutral"}>{plan.name} plan</Tag>
              </div>
              <Row label="Your name" help="Every email is signed with it. People answer a person.">
                <input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Jane Doe" autoComplete="name" />
              </Row>
              <Row label="Email signature" help="Added under every reply you send from the inbox." stack>
                <textarea className="textarea" style={{ minHeight: 76 }} value={form.signature} onChange={(e) => set("signature", e.target.value)} placeholder={"Jane Doe\nCEO, Acme\n+1 415 555 0100"} />
              </Row>
            </div>
          </section>

          <section id="company" className={s.section}>
            <h2>Company &amp; offer</h2>
            <div className={s.card}>
              <Row label="Company" help="As people would write it.">
                <input className="input" value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="Acme Inc." autoComplete="organization" />
              </Row>
              <Row label="Website" help="Your autopilot reads it before writing.">
                <div className={s.site}>
                  <CompanyLogo domain={domainOf(form.website)} name={form.company || "Company"} size={22} />
                  <input value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="acme.com" inputMode="url" aria-label="Website" />
                </div>
              </Row>
              <Row label="What you offer" help="Two or three sentences with proof: customers, traction, prices. The more specific, the better the emails." stack>
                <textarea className="textarea" value={form.offer} onChange={(e) => set("offer", e.target.value)} placeholder="We help clinics cut no-shows with SMS reminders. 40 clinics use it, no-shows down 31%." />
              </Row>
            </div>
          </section>

          {project && (
            <section id="project" className={s.section}>
              <h2>This project <span className={s.h2Sub}>{project.name}</span></h2>
              <div className={s.card}>
                <Row label="Sender first name" help="How this project's emails are signed.">
                  <input className="input" value={proj.senderName} onChange={(e) => setProj({ ...proj, senderName: e.target.value })} placeholder="Jane" />
                </Row>
                <Row label="Website">
                  <div className={s.site}>
                    <CompanyLogo domain={domainOf(proj.website)} name={project.name} size={22} />
                    <input value={proj.website} onChange={(e) => setProj({ ...proj, website: e.target.value })} placeholder="acme.com" aria-label="Project website" />
                  </div>
                </Row>
                <Row label="Offer" help="Used by campaigns you launch from now on." stack>
                  <textarea className="textarea" value={proj.offer} onChange={(e) => setProj({ ...proj, offer: e.target.value })} />
                </Row>
                <div className={s.cardFoot}>
                  <span>{projDirty ? "Unsaved project changes" : "Saved"}</span>
                  <button type="button" className="btn btn-primary btn-sm" onClick={saveProject} disabled={savingProj || !projDirty}>{savingProj ? <Icon name="loader" size="sm" className="spin" /> : null}Save project</button>
                </div>
              </div>
            </section>
          )}

          <section id="appearance" className={s.section}>
            <h2>Appearance</h2>
            <div className={s.card}>
              <Row label="Theme" help="Applies to the app on this device.">
                <div className={s.themes} role="radiogroup" aria-label="Theme">
                  {(["light", "dark"] as const).map((t) => (
                    <button key={t} type="button" role="radio" aria-checked={theme === t} className={s.theme} onClick={() => setTheme(t)}>
                      <span className={s.themeArt} data-theme-art={t}><i /><i /><i /></span>
                      {t === "light" ? "Light" : "Dark"}
                    </button>
                  ))}
                </div>
              </Row>
            </div>
          </section>

          <section id="sending" className={s.section}>
            <h2>Sending</h2>
            <div className={s.card}>
              <Row label="Outbound email" help={sending === null ? "Checking…" : sending ? "Connected. Campaigns send from warmed inboxes set up for you." : "Not connected on this server yet. Nothing is sent until it is."}>
                {sending === null ? <Skeleton w={84} h={20} r={6} /> : <Tag tone={sending ? "ok" : "warn"} live={Boolean(sending)}>{sending ? "Connected" : "Not connected"}</Tag>}
              </Row>
              <Row label="Mailboxes, sender name and blocked contacts" help="Who you never email, and the inboxes your emails leave from.">
                <Link href="/app/sending" className="btn btn-ghost btn-sm">Open sending<Icon name="arrow-right" size="sm" /></Link>
              </Row>
              <Row label="Reply alerts and booking link" help="Slack alerts for hot replies, and the time-picker every drafted answer offers.">
                <Link href="/app/integrations" className="btn btn-ghost btn-sm">Integrations<Icon name="arrow-right" size="sm" /></Link>
              </Row>
            </div>
          </section>

          <section id="account" className={s.section}>
            <h2>Account</h2>
            <div className={s.card}>
              <Row label="Plan" help={`${plan.name} · ${account.balance.toLocaleString()} emails left`}>
                <Link href="/app/billing" className="btn btn-ghost btn-sm">Plan &amp; billing<Icon name="arrow-right" size="sm" /></Link>
              </Row>
              <Row label="Signed in as" help={account.email || "This browser only"}>
                {hasSupabase && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { clearLocalAccount(); const f = document.createElement("form"); f.method = "post"; f.action = "/auth/signout"; document.body.appendChild(f); f.submit(); }}><Icon name="logout" size="sm" />Sign out</button>}
              </Row>
              <Row label="Delete account" help="Removes your campaigns, replies and Data Rooms. We confirm by email first.">
                <a className={`btn btn-ghost btn-sm ${s.danger}`} href="mailto:hello@freshlien.com?subject=Delete%20my%20FreshLien%20account">Request deletion</a>
              </Row>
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
    </div>
  );
}
