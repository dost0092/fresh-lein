"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { ComposeSteps, SendPanel } from "@/components/app/Compose";
import { Section, Sheet } from "@/components/app/Sheet";
import type { BriefDraft } from "@/lib/briefDraft";
import type { OutreachGoal } from "@/lib/outreach";
import c from "./compose.module.css";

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
  saved: boolean; draft: BriefDraft; onChange: (d: BriefDraft) => void; onBack: (step: 0 | 1) => void; onSubmit: () => void; busy: boolean;
  error: { text: string; upgrade?: boolean } | null; balance: number; market: string;
}) {
  const [tried, setTried] = useState(false);

  const bad = problems(draft);
  const blanks = draft.body.match(/\[[^\]]+\]/g) ?? [];
  const set = <K extends keyof BriefDraft>(k: K, v: BriefDraft[K]) => onChange({ ...draft, [k]: v });
  const field = (k: Key, label: string, help?: string, rows?: number, max = 800, className = c.field) => {
    const err = tried ? bad[k] : undefined;
    const props = {
      id: `brief-${k}`, className: className === c.field ? rows ? "textarea" : "input" : undefined, value: draft[k], placeholder: k === "sender" ? "Your name" : undefined, maxLength: max, disabled: busy, "aria-invalid": err ? true : undefined, "aria-describedby": err || help ? `brief-${k}-help` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value),
    };
    return (
      <div className={className}>
        <label htmlFor={props.id} className={k === "body" ? "sr-only" : undefined}>{label}</label>
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
        {err ? <small id={`brief-${k}-help`} className="field-error" role="alert">{err}</small> : help && <small id={`brief-${k}-help`}>{help}</small>}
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
    <Sheet title="New campaign" actions={<span className={c.saved} role="status">{saved ? <><Icon name="check" size="xs" />Saved on this device</> : "Not saved on this device"}</span>}>
      <ComposeSteps at={2} disabled={busy} onGo={onBack} />
      <form className={c.review} onSubmit={submit} noValidate>
        <div className={c.main}>
          <div className={c.ask}><h2>Read it before it goes.</h2><p>This is the first email. Change anything. We rewrite it for each person, so nobody gets the same one.</p></div>
          <section aria-label="First email">
            <div className={c.letter}>
              {field("sender", "From", undefined, undefined, 80, "")}
              {field("subject", "Subject", undefined, undefined, 200, "")}
              {field("body", "Email", undefined, 9, 3000, c.body)}
              {draft.followUps.map((f, i) => <div key={i} className={c.follow}><span>Day {f.day}</span><p>{f.body}</p></div>)}
            </div>
            <p className={c.under}>{"{first} becomes their first name, {their_company} their company."}{draft.followUps.length > 0 && " Follow-ups only go to people who haven’t answered."}{blanks.length > 0 && <> <b>Fill in the {blanks.length === 1 ? "part" : `${blanks.length} parts`} in [brackets] if you can.</b></>}</p>
          </section>
          <Section title="What we work from">
            <div className={c.fields}>
              <div className={c.pair}>
                {field("company", "Your company", undefined, undefined, 80)}
                {field("audience", "Who we write to", market ? `In ${market}.` : undefined, 2)}
              </div>
              {field("offer", "What you offer", undefined, 3, 1200)}
              {field("problem", "What’s bugging them today", "Optional. The emails get better with it.", 2)}
            </div>
          </Section>
        </div>
        <SendPanel goal={draft.goal as OutreachGoal} to={draft.audience} where={market} from={draft.sender} company={draft.company} pace={draft.pace} onPace={(n) => set("pace", n)}
          autopilot={draft.autopilot} onAutopilot={(on) => set("autopilot", on)} balance={balance} busy={busy} error={error}
          note={tried && Object.keys(bad).length > 0 && <small className="field-error" role="alert">{Object.values(bad)[0]}</small>} />
      </form>
    </Sheet>
  );
}
