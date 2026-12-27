"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Skeleton, Switch, Tag, useToast } from "@/components/ui/kit";
import { CompanyLogo, Person, domainOf } from "@/components/ui/Identity";
import { Select } from "@/components/ui/Select";
import { useDensity } from "@/components/app/Density";
import { useTheme } from "@/components/ThemeToggle";
import { useProfile, type Profile } from "@/components/app/useProfile";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useAlerts } from "@/components/app/useReplies";
import { useSetup } from "@/components/app/useSetup";
import { openShortcuts } from "@/components/app/Shortcuts";
import { Section, Sheet, sheet } from "@/components/app/Sheet";
import { TABS, isTab, type SettingsTab } from "@/components/app/settingsIndex";
import { clearLocalAccount } from "@/lib/accountSync";
import { downloadMyData } from "@/lib/exportData";
import { GREETINGS, SIGNOFFS, UNDO_SECONDS, inYourWords, usePrefs, type Prefs } from "@/lib/prefs";
import { SAMPLE_EVENT, sampleAllowed, sampleHidden, setSampleHidden } from "@/lib/sampleClient";
import type { Project } from "@/lib/types";
import s from "@/components/app/settings.module.css";
import tabs from "@/components/ui/tabs.module.css";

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

/** Only there when something changed. `form` lets it sit outside the form it saves. */
function SaveBar({ dirty, discard, pending = false, label, form }: { dirty: boolean; discard: () => void; pending?: boolean; label: string; form?: string }) {
  if (!dirty) return null;
  return (
    <div className={s.saveBar}>
      <span role="status">{pending ? "Saving…" : "Unsaved changes"}</span>
      <button type="button" className="btn btn-quiet btn-sm" onClick={discard} disabled={pending}>Discard</button>
      <button className="btn btn-primary btn-sm" type="submit" form={form} disabled={pending}>
        {pending && <Icon name="loader" size="sm" className="spin" />}{label}
      </button>
    </div>
  );
}

/** Text changes wait for Save, so closing the tab with some left asks first. */
function useLeaveGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [dirty]);
}

// Keep project edits independent of the profile form and background account refreshes.
function ProjectForm({ project }: { project: Project }) {
  const toast = useToast();
  const [draft, setDraft] = useState<Partial<Pick<Project, "senderName" | "website" | "offer">>>({});
  const [saving, setSaving] = useState(false);
  const { senderName, website, offer } = { ...project, ...draft };
  const dirty = senderName !== project.senderName || website !== project.website || offer !== project.offer;
  useLeaveGuard(dirty);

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

const pick = <T extends string>(values: readonly T[], empty: string) => values.map((v) => [v, v || empty] as const);

/** How a drafted reply will open and close, with their own name on it. */
function ReplyPreview({ prefs, name, signature }: { prefs: Prefs; name: string; signature: string }) {
  const first = name.trim().split(/\s+/)[0] || "Jane";
  const text = inYourWords(`Hi Omar,\n\nThanks for coming back to me. Would Tuesday work for a short call?\n\n${first}`, prefs, name.trim() || "Jane", prefs.signature && Boolean(signature));
  return (
    <figure className={s.preview}>
      <figcaption>Example reply</figcaption>
      <p>{text}</p>
      {prefs.signature && signature && <p className={s.previewSign}>{signature}</p>}
    </figure>
  );
}

function AlertsPanel() {
  const { state, change } = useAlerts();
  const toast = useToast();
  const help = state === "blocked" ? "Your browser is blocking alerts from FreshLien. Allow them in its site settings, then come back."
    : state === "unsupported" ? "This browser can’t show alerts. Slack works everywhere."
    : "A small alert on this computer while FreshLien is open in a tab. We check every three minutes.";
  return (
    <Section title="Alerts">
      <div className={s.card}>
        <Row label="When someone replies" help={help}>
          <Switch label="Alert me when someone replies" checked={state === "on"} disabled={state === "blocked" || state === "unsupported"}
            onChange={async (on) => { if (!(await change(on)) && on) toast({ tone: "info", title: "Alerts are still off", body: "Your browser didn’t allow them." }); }} />
        </Row>
        <Row label="Slack" help="Every reply in a channel you pick, even with FreshLien closed.">
          <Link href="/app/integrations" className="btn btn-ghost btn-sm">Set up in Integrations</Link>
        </Row>
      </div>
    </Section>
  );
}

function Settings() {
  const asked = useSearchParams().get("tab");
  const tab: SettingsTab = isTab(asked) ? asked : "general";
  const { profile, save } = useProfile();
  const [draft, setDraft] = useState<Partial<Profile>>({});
  const form = { ...profile, ...draft };
  const dirty = (Object.keys(draft) as (keyof Profile)[]).some((k) => form[k] !== profile[k]);
  useLeaveGuard(dirty);
  const toast = useToast();
  const { compact, change } = useDensity();
  const { choice, set: setTheme } = useTheme();
  const { account, loaded, project, plan, meter } = useAccount();
  const { prefs, set } = usePrefs();
  const setup = useSetup();
  const [nameError, setNameError] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sample, setSample] = useState<boolean | null>(null);
  useEffect(() => {
    const sync = () => setSample(sampleAllowed() ? !sampleHidden() : null);
    sync();
    window.addEventListener(SAMPLE_EVENT, sync);
    return () => window.removeEventListener(SAMPLE_EVENT, sync);
  }, []);

  function go(next: SettingsTab) {
    window.history.pushState(null, "", next === "general" ? "/app/settings" : `/app/settings?tab=${next}`);
    window.scrollTo({ top: 0 });
  }

  // Wait until the Profile section is on screen, then put the cursor where the name is missing.
  useEffect(() => { if (nameError && tab === "profile") document.getElementById("profile-name")?.focus(); }, [nameError, tab]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!dirty) return;
    if (!form.name.trim()) {
      setNameError(true); go("profile");
      return;
    }
    save({ ...form, name: form.name.trim() });
    setDraft({});
    toast({ tone: "ok", title: "Settings saved" });
  }

  async function download() {
    setExporting(true);
    try { await downloadMyData(); toast({ tone: "ok", title: "Your data is in your downloads" }); }
    catch (e) { toast({ tone: "danger", title: "Couldn’t download your data", body: (e as Error).message }); }
    finally { setExporting(false); }
  }

  const signature = form.signature || [form.name, form.company].filter(Boolean).join("\n");

  return (
    <Sheet title="Settings">
      <div className={sheet.layout}>
        <nav className={sheet.toc} aria-label="Settings">
          {TABS.map(([id, label]) => (
            <a key={id} href={`/app/settings?tab=${id}`} className={tabs.tab} aria-current={tab === id ? "page" : undefined}
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(id); }}>{label}</a>
          ))}
        </nav>
        <div className={s.body}>
          {tab === "general" && (
            <Section title="General">
              <div className={s.card}>
                <Row label="Theme" help="System follows this device, day and night.">
                  <div className={s.themes} role="radiogroup" aria-label="Theme">
                    {([["light", "sun", "Light"], ["dark", "moon", "Dark"], ["system", "monitor", "System"]] as const).map(([t, icon, label]) => (
                      <label key={t}>
                        <input type="radio" name="theme" value={t} checked={choice === t} onChange={() => setTheme(t)} />
                        <Icon name={icon} size="sm" />{label}
                      </label>
                    ))}
                  </div>
                </Row>
                <Row label="Spacing" help="How close the rows sit in lists and tables.">
                  <div className={s.themes} role="radiogroup" aria-label="Spacing">
                    {[false, true].map(value => (
                      <label key={String(value)}>
                        <input type="radio" name="density" checked={value === compact} onChange={() => change(value)} />
                        {value ? "Compact" : "Standard"}
                      </label>
                    ))}
                  </div>
                </Row>
                {sample !== null && (
                  <Row label="Sample data" help="Made-up people, for showing FreshLien to someone. Only admins see it.">
                    <Switch label="Show sample data" checked={sample} onChange={(on) => setSampleHidden(!on)} />
                  </Row>
                )}
                <Row label="Keyboard shortcuts" help="Press ? on any page.">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={openShortcuts}>See the list</button>
                </Row>
              </div>
            </Section>
          )}

          <form id="profile-form" onSubmit={submit} aria-label="Profile and company settings" hidden={tab !== "profile" && tab !== "company"}>
            <div hidden={tab !== "profile"}>
              <Section title="Profile">
                <div className={s.card}>
                  <div className={s.who}>
                    <Person name={form.name || account.name || "You"} photo={account.avatar} size={36} />
                    <span className={s.whoText}>
                      <b>{form.name || account.name || "Your name"}</b>
                      <small>{account.email || form.email || (loaded ? "This browser only" : "Loading…")}</small>
                    </span>
                  </div>
                  <Row field="profile-name" label="Your name" help="The name on your emails.">
                    <span className={s.fieldStack}>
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
            </div>
            <div hidden={tab !== "company"}>
              <Section title="Company">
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
            </div>
          </form>
          {project && <div hidden={tab !== "company"}><ProjectForm key={project.id} project={project} /></div>}

          {tab === "campaigns" && (
            <Section title="Campaigns">
              <div className={s.card}>
                <Row field="usual-pace" label="Usual emails a day" help="Where a new campaign starts. You can change it before you send.">
                  <span className={s.range}>
                    <input id="usual-pace" aria-describedby="usual-pace-help" className="range" type="range" min={10} max={100} step={5} value={prefs.pace} onChange={(e) => set({ pace: Number(e.target.value) })} />
                    <output htmlFor="usual-pace">{prefs.pace}</output>
                  </span>
                </Row>
                <Row label="Start on Autopilot" help={prefs.autopilot ? "New campaigns send and follow up by themselves." : "You see the people before the first email goes out."}>
                  <Switch label="Start new campaigns on Autopilot" checked={prefs.autopilot} onChange={(autopilot) => set({ autopilot })} />
                </Row>
                <Row label="Never email" help="Competitors, clients, anyone who said no.">
                  <Link href="/app/sending#do-not-contact" className="btn btn-ghost btn-sm">Open the list</Link>
                </Row>
                <Row label="Mailboxes" help={setup.text}>
                  {setup.loading ? <Skeleton w={84} h={20} r={4} /> : <Tag tone={setup.tone}>{setup.tag}</Tag>}
                </Row>
              </div>
            </Section>
          )}

          {tab === "replies" && (
            <Section title="Replies">
              <div className={s.card}>
                <Row label="Draft an answer for me" help={prefs.autoDraft ? "It’s written when you open a reply. Nothing sends until you press Send." : "The box starts empty. You can still ask for a draft."}>
                  <Switch label="Draft an answer when I open a reply" checked={prefs.autoDraft} onChange={(autoDraft) => set({ autoDraft })} />
                </Row>
                <Row label="Start with">
                  <Select label="Greeting" value={prefs.greeting} options={pick(GREETINGS, "As written")} onChange={(v) => set({ greeting: v as Prefs["greeting"] })} />
                </Row>
                <Row label="End with">
                  <Select label="Sign-off" value={prefs.signoff} options={pick(SIGNOFFS, "As written")} onChange={(v) => set({ signoff: v as Prefs["signoff"] })} />
                </Row>
                <Row label="Add my signature" help="You can still leave it off a single reply.">
                  <Switch label="Add my signature to replies" checked={prefs.signature} onChange={(on) => set({ signature: on })} />
                </Row>
                <ReplyPreview prefs={prefs} name={form.name} signature={signature} />
                <Row label="Undo send" help="How long a reply waits, in case you spot something.">
                  <Select label="Undo send" value={String(prefs.undoSeconds)} options={UNDO_SECONDS.map((n) => [String(n), n ? `${n} seconds` : "Off"] as const)} onChange={(v) => set({ undoSeconds: Number(v) })} />
                </Row>
                <Row label="Booking link" help="Your Calendly or Cal.com page, for people who want a call.">
                  <Link href="/app/integrations" className="btn btn-ghost btn-sm">Set up in Integrations</Link>
                </Row>
              </div>
            </Section>
          )}

          {tab === "alerts" && <AlertsPanel />}

          {tab === "data" && (
            <Section title="Your data">
              <div className={s.card}>
                <Row label="Download your data" help="Your profile, campaigns, replies, interested people and do-not-contact list in one file.">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={download} disabled={exporting}>
                    <Icon name={exporting ? "loader" : "export"} size="sm" className={exporting ? "spin" : undefined} />{exporting ? "Collecting…" : "Download"}
                  </button>
                </Row>
                <Row label="What we keep" help="What we store, why, and who can see it.">
                  <Link href="/privacy" className="btn btn-ghost btn-sm">Privacy policy</Link>
                </Row>
                <Row label="Delete account" help="We confirm by email before removing campaigns, replies and data rooms.">
                  <a className={`btn btn-ghost btn-sm ${s.danger}`} href="mailto:hello@freshlien.com?subject=Delete%20my%20FreshLien%20account">Request deletion</a>
                </Row>
              </div>
            </Section>
          )}

          {tab === "account" && (
            <Section title="Account">
              <div className={s.card}>
                <Row label={loaded ? `${plan.name} plan` : "Your plan"} help={loaded ? `${account.balance.toLocaleString()} emails left, ${account.sentThisMonth.toLocaleString()} sent this month` : "Loading…"}>
                  <span className={s.usage}>
                    <span className={s.meter} aria-hidden="true"><i style={{ width: `${Math.round(meter * 100)}%` }} /></span>
                    <Link href="/app/billing" className="btn btn-ghost btn-sm">Plan &amp; billing</Link>
                  </span>
                </Row>
                <Row label="Signed in as" help={account.email || (loaded ? "This browser only" : "Loading…")}>
                  <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
                    <button type="submit" className="btn btn-ghost btn-sm">Log out</button>
                  </form>
                </Row>
                {account.signedIn && (
                  <Row label="Other devices" help="Left it open somewhere? This logs you out here at once, and everywhere else within the hour.">
                    <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
                      <input type="hidden" name="scope" value="everywhere" />
                      <button type="submit" className="btn btn-ghost btn-sm">Log out everywhere</button>
                    </form>
                  </Row>
                )}
                <Row label="Help" help="Write to us, or talk to someone on the team.">
                  <span className={s.pair}>
                    <a href="mailto:hello@freshlien.com" className="btn btn-ghost btn-sm">Email us</a>
                    <Link href="/book" className="btn btn-ghost btn-sm">Book a call</Link>
                  </span>
                </Row>
              </div>
            </Section>
          )}

          <SaveBar form="profile-form" dirty={dirty} discard={() => { setDraft({}); setNameError(false); }} label="Save changes" />
        </div>
      </div>
    </Sheet>
  );
}

export default function SettingsPage() {
  return <Suspense><Settings /></Suspense>;
}
