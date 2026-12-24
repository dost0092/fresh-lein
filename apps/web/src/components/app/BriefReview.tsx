"use client";

import { useState } from "react";
import { ComposeSteps, SendPanel } from "@/components/app/Compose";
import { Field, Panel, Section, Sheet } from "@/components/app/Sheet";
import { withMail, type BriefDraft } from "@/lib/briefDraft";
import { missingFacts, missingMail, sizeText } from "@/lib/facts";
import type { OutreachGoal } from "@/lib/outreach";
import c from "./compose.module.css";

/** The last look before a campaign goes: the first email, editable, and what it was written from. */
export function BriefReview({ saved, draft, onChange, onBack, onSubmit, busy, blocked, error, balance, market, children }: {
  saved: React.ReactNode; draft: BriefDraft; onChange: (d: BriefDraft) => void; onBack: (step: 0 | 1 | 2) => void; onSubmit: () => void; busy: boolean; blocked?: boolean;
  error: { text: string; upgrade?: boolean } | null; balance: number; market: string; /** The people found, when we can look them up here. */ children?: React.ReactNode;
}) {
  const [tried, setTried] = useState(false);
  const mail: { subject?: string; body?: string } = missingMail(draft.subject, draft.body);
  const facts = missingFacts(draft.goal as OutreachGoal, draft);
  const line = (k: "subject" | "body", label: string, rows?: number) => {
    const err = tried ? mail[k] : undefined;
    const props = {
      id: `brief-${k}`, value: draft[k], maxLength: rows ? 3000 : 200, disabled: busy, "aria-invalid": err ? true : undefined, "aria-describedby": err ? `brief-${k}-help` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange({ ...draft, [k]: e.target.value, own: true }),
    };
    return (
      <div className={rows ? c.body : ""}>
        <label htmlFor={props.id} className={rows ? "sr-only" : undefined}>{label}</label>
        {rows ? <textarea rows={rows} {...props} /> : <input {...props} />}
        {err && <small id={`brief-${k}-help`} className="field-error" role="alert">{err}</small>}
      </div>
    );
  };

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setTried(true);
    if (Object.keys(facts).length) { onBack(2); return; }
    const first = Object.keys(mail)[0];
    if (first) { document.getElementById(`brief-${first}`)?.focus(); return; }
    onSubmit();
  }

  const rows: [string, string][] = [
    ["Who", [draft.audience, market].filter(Boolean).join(", ")], ["Job titles", draft.titles.join(", ")], ["Company size", sizeText(draft.size) || "Any size"],
    ["Offer", draft.offer], ["Raising", draft.amount], ["Problem", draft.problem], ["Proof", draft.proof || "None yet"], ["Good examples", draft.examples], ["Leave out", draft.avoid],
  ];

  return (
    <Sheet title="New campaign" actions={saved}>
      <ComposeSteps at={3} disabled={busy} onGo={onBack} />
      <form className={c.review} onSubmit={submit} noValidate>
        <div className={c.main}>
          <div className={c.ask}><h2>Read it before it goes.</h2><p>This is the first email. We write the opening again for each person, so nobody gets the same one.</p></div>
          <section aria-label="First email">
            <div className={c.letter}>
              <div><span className={c.from}>From</span><span className={c.name}>{draft.sender}</span></div>
              {line("subject", "Subject")}
              {line("body", "Email", 9)}
              {draft.followUps.map((f, i) => <div key={i} className={c.follow}><span>Day {f.day}</span><p>{f.body}</p></div>)}
            </div>
            <p className={c.under}>{"{about_them} becomes a line about their company. {first} is their first name, {their_company} their company."} Follow-ups only go to people who haven’t answered.
              {draft.own && <> <button type="button" className={c.text} disabled={busy} onClick={() => onChange(withMail({ ...draft, own: false }))}>Undo my changes</button></>}</p>
          </section>
          {children}
          <Section title="What we work from" more={<button type="button" className="btn btn-ghost btn-xs" disabled={busy} onClick={() => onBack(2)}>Change</button>}>
            <Panel>{rows.filter(([, v]) => v.trim()).map(([k, v]) => <Field key={k} label={k}><span className={c.fact}>{v}</span></Field>)}</Panel>
          </Section>
        </div>
        <SendPanel goal={draft.goal as OutreachGoal} to={draft.audience} where={market} from={draft.sender} company={draft.company} pace={draft.pace} onPace={(n) => onChange({ ...draft, pace: n })}
          autopilot={draft.autopilot} onAutopilot={(on) => onChange({ ...draft, autopilot: on })} balance={balance} busy={busy} disabled={blocked} error={error}
          note={tried && Object.keys(mail).length > 0 ? <small className="field-error" role="alert">{Object.values(mail)[0]}</small>
            : draft.goal === "raise" && <small>The first email never mentions the amount or the terms. Raising under Rule 506(b)? Check with your lawyer before writing to investors you don’t know.</small>} />
      </form>
    </Sheet>
  );
}
