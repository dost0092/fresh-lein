"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Skeleton, Tag, useToast } from "@/components/ui/kit";
import { CompanyLogo, Person, domainOf } from "@/components/ui/Identity";
import { useDensity } from "@/components/app/Density";
import { Rows2, Rows3 } from "lucide-react";
import { useTheme } from "@/components/ThemeToggle";
import { useProfile, type Profile } from "@/components/app/useProfile";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useSetup } from "@/components/app/useSetup";
import { Section, Sheet, type TocItem } from "@/components/app/Sheet";
import { clearLocalAccount } from "@/lib/accountSync";
import { hasSupabase } from "@/lib/supabase/config";
import type { Project } from "@/lib/types";
import s from "@/components/app/settings.module.css";

const SECTIONS: TocItem[] = [
  { id: "profile", label: "Profile", icon: "user" },
  { id: "company", label: "Company & offer", icon: "company" },
  { id: "project", label: "Project", icon: "folder" },
  { id: "appearance", label: "Appearance", icon: "sun" },
  { id: "sending", label: "Sending", icon: "send" },
  { id: "account", label: "Account", icon: "key" },
];
const WITHOUT_PROJECT = SECTIONS.filter((x) => x.id !== "project");

function Row({ label, help, children, field }: { label: string; help?: string; children: React.ReactNode; field?: string }) {
  return (
    <div className={s.row}>
      <div className={s.rowText}>
        {field ? <label htmlFor={field}>{label}</label> : <b>{label}</b>}
        {help && <small id={field && field + "-help"}>{help}</small>}
      </div>
      <div className={s.rowControl}>{children}</div>
    </div>
  );
}

function SaveBar({ dirty, discard, pending = false, label }: { dirty: boolean; discard: () => void; pending?: boolean; label: string }) {
  return (
    <div className={s.saveBar} data-dirty={dirty || undefined}>
      <span role="status">{pending ? "Saving…" : dirty ? "Unsaved changes" : ""}</span>
      {dirty && <button type="button" className="btn btn-quiet btn-sm" onClick={discard} disabled={pending}>Discard</button>}
      <button className="btn btn-primary btn-sm" type="submit" disabled={pending || !dirty}>
        {pending && <Icon name="loader" size="sm" className="spin" />}{label}
      </button>
    </div>
  );
}

// Keep project edits independent of the profile form and background account refreshes.
function ProjectForm({ project }: { project: Project }) {
  const toast = useToast();
  const [draft, setDraft] = useState<Partial<Pick<Project, "senderName" | "website" | "offer">>>({});
  const [saving, setSaving] = useState(false);
  const { senderName, website, offer } = { ...project, ...draft };
  const dirty = senderName !== project.senderName || website !== project.website || offer !== project.offer;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty || saving) return;
    setSaving(true);
    try {
      const r = await fetch("/api/projects", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: project.id, ...draft }),
      });
      if (!r.ok) throw new Error();
      setDraft({});
      refreshAccount();
      toast({ tone: "ok", title: "Project saved" });
    } catch {
      toast({ tone: "danger", title: "Couldn’t save the project", body: "Your edits are safe. Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Section id="project" title="Project" note={<span className={s.project}>{project.name}</span>}>
      <form onSubmit={submit} aria-label="Project settings" aria-busy={saving}>
        <div className={s.card}>
          <Row field="sender" label="Sender first name" help="Signs emails from this project.">
            <input id="sender" aria-describedby="sender-help" className="input" maxLength={80} disabled={saving} value={senderName}
              onChange={(e) => setDraft({ ...draft, senderName: e.target.value })} placeholder="Jane" />
          </Row>
          <Row field="project-site" label="Project website">
            <div className={s.site}>
              <CompanyLogo domain={domainOf(website)} name={project.name} size={20} />
              <input id="project-site" inputMode="url" autoCapitalize="none" maxLength={300} disabled={saving} value={website}
                onChange={(e) => setDraft({ ...draft, website: e.target.value })} placeholder="acme.com" />
            </div>
          </Row>
          <Row field="project-offer" label="Project offer" help="Used for new campaigns in this project.">
            <textarea id="project-offer" aria-describedby="project-offer-help" className="textarea" maxLength={600} disabled={saving} value={offer}
              onChange={(e) => setDraft({ ...draft, offer: e.target.value })} />
          </Row>
        </div>
        <SaveBar dirty={dirty} pending={saving} discard={() => setDraft({})} label="Save project" />
      </form>
    </Section>
  );
}

export default function SettingsPage() {
  const { profile, save } = useProfile();
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const form = { ...profile, ...draft };
  const dirty = (Object.keys(draft) as (keyof Profile)[]).some((k) => form[k] !== profile[k]);
  const toast = useToast();
  const { compact, change } = useDensity();
  const { theme, set: setTheme } = useTheme();
  const { account, loaded, project, plan } = useAccount();
  const setup = useSetup();
  const [nameError, setNameError] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    if (!form.name.trim()) { setNameError(true); document.getElementById("profile-name")?.focus(); return; }
    save({ ...form, name: form.name.trim() });
    setDraft({});
    toast({ tone: "ok", title: "Settings saved" });
  }

  return (
    <Sheet title="Settings" sub="Your name, your company, your account." toc={project ? SECTIONS : WITHOUT_PROJECT}>
      <div className={s.body}>
        <form className={s.profile} onSubmit={submit} aria-label="Profile and company settings">
          <Section id="profile" title="Profile">
            <div className={s.card}>
              <div className={s.who}>
                <Person name={form.name || account.name || "You"} photo={account.avatar} size={36} />
                <span className={s.whoText}>
                  <b>{form.name || account.name || "Your name"}</b>
                  <small>{account.email || form.email || (loaded ? "This browser only" : "Loading…")}</small>
                </span>
                {loaded && <Tag tone={account.plan !== "free" ? "ok" : "neutral"}>{plan.name} plan</Tag>}
              </div>
              <Row field="profile-name" label="Your name" help="The name on your emails.">
                <span style={{ display: "grid", gap: 6, width: "100%", minWidth: 0 }}>
                <input id="profile-name" aria-describedby="profile-name-help" className="input" maxLength={120} value={form.name}
                  aria-invalid={nameError || undefined} onChange={(e) => { setNameError(false); setDraft({ ...draft, name: e.target.value }); }} placeholder="Jane Doe" autoComplete="name" />
                {nameError && <small className="field-error" role="alert">Add your name. It signs every email.</small>}
                </span>
              </Row>
              <Row field="signature" label="Email signature" help="Goes under the replies you send.">
                <textarea id="signature" aria-describedby="signature-help" className="textarea" maxLength={600} value={form.signature}
                  onChange={(e) => setDraft({ ...draft, signature: e.target.value })} placeholder={"Jane Doe\nFounder, Acme"} />
              </Row>
            </div>
          </Section>
          <Section id="company" title="Company & offer">
            <div className={s.card}>
              <Row field="company-name" label="Company name">
                <input id="company-name" className="input" value={form.company} maxLength={160}
                  onChange={(e) => setDraft({ ...draft, company: e.target.value })} placeholder="Acme Inc." autoComplete="organization" />
              </Row>
              <Row field="company-site" label="Website" help="We read this to learn what you sell.">
                <div className={s.site}>
                  <CompanyLogo domain={domainOf(form.website)} name={form.company || "Company"} size={20} />
                  <input id="company-site" aria-describedby="company-site-help" maxLength={300} value={form.website}
                    onChange={(e) => setDraft({ ...draft, website: e.target.value })} placeholder="acme.com" autoCapitalize="none" inputMode="url" />
                </div>
              </Row>
              <Row field="company-offer" label="What you offer" help="Who is it for, and what does it fix?">
                <textarea id="company-offer" aria-describedby="company-offer-help" className="textarea" maxLength={2000} value={form.offer}
                  onChange={(e) => setDraft({ ...draft, offer: e.target.value })} placeholder="We help clinics reduce missed appointments with text reminders." />
              </Row>
            </div>
          </Section>
          <SaveBar dirty={dirty} discard={() => setDraft({})} label="Save changes" />
        </form>
        {project && <ProjectForm key={project.id} project={project} />}
        <Section id="appearance" title="Appearance">
          <div className={s.card}>
            <Row label="Theme" help="Applies immediately on this device.">
              <div className={s.themes} role="radiogroup" aria-label="Theme">
                {(["light", "dark"] as const).map((t) => (
                  <label key={t}>
                    <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => setTheme(t)} />
                    <Icon name={t === "light" ? "sun" : "moon"} size="sm" />{t === "light" ? "Light" : "Dark"}
                  </label>
                ))}
              </div>
            </Row>
            <Row label="Workspace density" help="Adjust spacing in desktop navigation, tables and lists.">
              <div className={s.themes} role="radiogroup" aria-label="Workspace density">
                {[false, true].map(value => (
                  <label key={String(value)}>
                    <input type="radio" name="density" checked={value === compact} onChange={() => change(value)} />
                    {value ? <Rows3 size={15} aria-hidden /> : <Rows2 size={15} aria-hidden />}
                    {value ? "Compact" : "Standard"}
                  </label>
                ))}
              </div>
            </Row>
          </div>
        </Section>
        <Section id="sending" title="Sending">
          <div className={s.card}>
            <Row label="Mailboxes" help={setup.text}>
              {setup.loading ? <Skeleton w={84} h={20} r={4} /> : <Tag tone={setup.tone}>{setup.tag}</Tag>}
            </Row>
            <Row label="Do-not-contact" help="People and companies we never email.">
              <Link href="/app/sending" className="btn btn-ghost btn-sm">Open sending<Icon name="arrow-right" size="sm" /></Link>
            </Row>
            <Row label="Alerts and booking" help="Your calendar link and Slack alerts.">
              <Link href="/app/integrations" className="btn btn-ghost btn-sm">Integrations<Icon name="arrow-right" size="sm" /></Link>
            </Row>
          </div>
        </Section>
        <Section id="account" title="Account">
          <div className={s.card}>
            <Row label="Plan" help={loaded ? `${plan.name} · ${account.balance.toLocaleString()} emails left` : "Loading…"}>
              <Link href="/app/billing" className="btn btn-ghost btn-sm">Plan &amp; billing<Icon name="arrow-right" size="sm" /></Link>
            </Row>
            <Row label="Signed in as" help={account.email || (loaded ? "This browser only" : "Loading…")}>
              {hasSupabase && <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
                <button type="submit" className="btn btn-ghost btn-sm"><Icon name="logout" size="sm" />Sign out</button>
              </form>}
            </Row>
            <Row label="Delete account" help="We confirm by email before removing campaigns, replies and data rooms.">
              <a className={`btn btn-ghost btn-sm ${s.danger}`} href="mailto:hello@freshlien.com?subject=Delete%20my%20FreshLien%20account"><Icon name="trash" size="sm" />Request deletion</a>
            </Row>
          </div>
        </Section>
      </div>
    </Sheet>
  );
}
