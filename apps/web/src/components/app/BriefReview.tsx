"use client";

import Link from "next/link";
import { useState } from "react";
import { CampaignPath } from "./CampaignOutline";
import { Icon } from "@/components/Icon";
import { Notice, PageTitle, Panel, Section, sheet } from "@/components/app/Sheet";
import type { BriefDraft } from "@/lib/briefDraft";
import { PRICE_PER_EMAIL } from "@/lib/plans";
import { SETUP_PROMISE } from "@/lib/setup";
import s from "./new.module.css";

type Key = "company" | "audience" | "problem" | "offer" | "sender" | "subject" | "body";

const problems = (d: BriefDraft): Partial<Record<Key, string>> => ({
  ...(d.company.trim() ? {} : { company: "Add your company name." }),
  ...(d.audience.trim().length >= 3 ? {} : { audience: "Say who you want to reach, for example “owners of dental clinics”." }),
  ...(d.offer.trim().length >= 8 ? {} : { offer: "Say what you offer, in a sentence." }),
  ...(d.sender.trim() ? {} : { sender: "Add the name the emails are signed with." }),
  ...(d.subject.trim() ? {} : { subject: "Add a subject." }),
  ...(d.body.trim().length >= 20 ? {} : { body: "Write the first email." }),
});

/** The last step before a campaign goes to the team: the brief and first email, all editable. */
export function BriefReview({ saved, draft, onChange, onBack, onSubmit, busy, error, balance, market }: {
  saved: boolean; draft: BriefDraft; onChange: (d: BriefDraft) => void; onBack: () => void; onSubmit: () => void; busy: boolean;
  error: { text: string; upgrade?: boolean } | null; balance: number; market: string;
}) {
  const [tried, setTried] = useState(false);

  const bad = problems(draft);
  const blanks = draft.body.match(/\[[^\]]+\]/g) ?? [];
  const set = <K extends keyof BriefDraft>(k: K, v: BriefDraft[K]) => onChange({ ...draft, [k]: v });
  const field = (k: Key, label: string, help: string, rows?: number, max = 800) => {
    const err = tried ? bad[k] : undefined;
    const props = {
      id: `brief-${k}`, className: rows ? "textarea" : "input", value: draft[k], maxLength: max, disabled: busy, "aria-invalid": err ? true : undefined, "aria-describedby": `brief-${k}-help`,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value),
    };
    return (
      <div className={s.reviewField}>
        <label htmlFor={props.id}>{label}</label>
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
        {err ? <small id={`brief-${k}-help`} className="field-error" role="alert">{err}</small> : <small id={`brief-${k}-help`}>{help}</small>}
      </div>
    );
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    const first = Object.keys(bad)[0];
    if (first) { document.getElementById(`brief-${first}`)?.focus(); return; }
    onSubmit();
  }

  return (
    <form className={`${sheet.page} ${s.reviewPage}`} onSubmit={submit} noValidate>
      <header className={sheet.head}>
        <div>
          <p className={sheet.eyebrow}><button type="button" className={s.back} disabled={busy} onClick={onBack}><Icon name="arrow-left" size="xs" />Start over from the website or brief</button></p>
          <PageTitle>Review your brief</PageTitle>
          <p className={sheet.sub}>Check the audience and first email before requesting setup.</p>
        </div>
        <span className={s.saved} role="status">{saved ? <><Icon name="check" size="xs" />Saved on this device</> : "Changes not saved on this device"}</span>
      </header>
      <CampaignPath review managed />
      <div className={s.review}>
        <div className={s.reviewMain}>
          <Section title="Brief">
            <Panel>
              <div className={s.reviewFields}>
                {field("company", "Company", "The name people see in your emails.", undefined, 80)}
                {field("audience", "Audience", `Who should hear from you, in ${market || "any market"}.`, 3)}
                {field("problem", "Problem", "What’s bugging them today? Optional, but the emails get better.", 2)}
                {field("offer", "Offer", "What you sell and what they get.", 3, 1200)}
              </div>
            </Panel>
          </Section>
          <Section title="First email" note="Changed for each person">
            <Panel>
              <div className={s.reviewFields}>
                {field("sender", "Signed by", "Your name, as you’d sign an email.", undefined, 80)}
                {field("subject", "Subject", "Short beats clever.", undefined, 200)}
                {field("body", "Email", "{first} becomes each person’s first name, {their_company} their company.", 10, 3000)}
                {blanks.length > 0 && <Notice icon="pen">Fill in the {blanks.length === 1 ? "part" : `${blanks.length} parts`} in [brackets] if you can. We’ll ask you about anything left.</Notice>}
              </div>
            </Panel>
          </Section>
          {draft.followUps.length > 0 && <Section title="Follow-ups" note="Only if they haven’t answered">
            <Panel>{draft.followUps.map((f, i) => <div key={i} className={s.follow}><b>Day {f.day}</b><p>{f.body}</p></div>)}</Panel>
          </Section>}
        </div>
        <aside className={s.launch} aria-label="Send for setup">
          <section className={s.checklist}>
            <b>{Object.keys(bad).length ? "Complete your brief" : "Required fields complete"}</b>
            <progress aria-label="Required fields complete" value={6 - Object.keys(bad).length} max={6} />
            {(Object.keys(bad) as Key[]).map(key => <button type="button" key={key} onClick={() => {
              setTried(true); document.getElementById("brief-" + key)?.focus();
            }}><Icon name="arrow-right" size="xs" />{bad[key]}</button>)}
          </section>
          <div className={s.control}>
            <label htmlFor="pace">Emails a day<b>{draft.pace}</b></label>
            <input id="pace" className={s.range} type="range" min={10} max={100} step={5} disabled={busy} value={draft.pace} onChange={(e) => set("pace", Number(e.target.value))} />
            <small>{balance.toLocaleString()} emails left, about {Math.ceil(balance / draft.pace)} {Math.ceil(balance / draft.pace) === 1 ? "day" : "days"} at this pace. Extra emails cost ${PRICE_PER_EMAIL.toFixed(2)} each.</small>
          </div>
          <div className={s.control}>
            <label>Autopilot<span className={s.toggle}><input type="checkbox" aria-label="Autopilot" disabled={busy} checked={draft.autopilot} onChange={(e) => set("autopilot", e.target.checked)} /><span aria-hidden="true" /></span></label>
            <small>{draft.autopilot ? "Once it’s set up, we send and follow up without asking again." : "You see the people before the first email goes out."}</small>
          </div>
          <ol className={s.nextSteps}>
            <li><b>You send it to us</b>Nothing goes out yet.</li>
            <li><b>We set it up {SETUP_PROMISE}</b>People, email checks, mailboxes. All us.</li>
            <li><b>It goes live</b>Watch it on the campaign page. Pause any time.</li>
          </ol>
          {error && <Notice tone="warn" icon="alert">{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</Notice>}
          {balance <= 0 && <Notice tone="warn" icon="billing" action={<Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>}>You’re out of emails.</Notice>}
          <button type="submit" className={s.execute} disabled={busy || balance <= 0}>{busy ? <><Icon name="loader" size="sm" className="spin" />Sending…</> : "Approve and send for setup"}</button>
          <p role="status">Sending it means you approve this brief and these emails.</p>
        </aside>
      </div>
    </form>
  );
}
