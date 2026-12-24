"use client";

import { useState } from "react";
import { ComposeSteps } from "@/components/app/Compose";
import { MailText } from "@/components/app/MailText";
import { Sheet } from "@/components/app/Sheet";
import { withMail, type BriefDraft } from "@/lib/briefDraft";
import { ANY_SIZE, missingFacts, QUESTIONS, SIZES, type FactKey } from "@/lib/facts";
import type { OutreachGoal } from "@/lib/outreach";
import c from "./compose.module.css";

/** What a campaign can't do without. We fill in what we already know; they add the rest. */
export function BriefFacts({ draft, onChange, onBack, onNext, market, saved }: {
  draft: BriefDraft; onChange: (d: BriefDraft) => void; onBack: (step: 0 | 1 | 2) => void; onNext: () => void; market: string; saved: React.ReactNode;
}) {
  const goal = draft.goal as OutreachGoal;
  const q = QUESTIONS[goal] ?? QUESTIONS.customers;
  const [tried, setTried] = useState(false);
  // Kept as typed, so a comma or a space isn't taken away mid-word.
  const [roles, setRoles] = useState(draft.titles.join(", "));
  const bad = missingFacts(goal, draft);
  const set = (patch: Partial<BriefDraft>) => onChange(withMail({ ...draft, ...patch }));
  const sizes = draft.size && draft.size !== ANY_SIZE ? draft.size.split(", ") : [];
  const toggle = (size: string) => {
    const next = SIZES.filter((x) => (x === size ? !sizes.includes(x) : sizes.includes(x)));
    set({ size: next.join(", ") });
  };

  const field = (k: Exclude<FactKey, "titles" | "size"> | "examples" | "avoid", label: string, hint: string, o: { rows?: number; max?: number; optional?: boolean; help?: string; off?: boolean } = {}) => {
    const err = tried && k in bad ? bad[k as FactKey] : undefined;
    const props = {
      id: `fact-${k}`, className: o.rows ? "textarea" : "input", value: draft[k], placeholder: hint, maxLength: o.max ?? 300, disabled: o.off,
      "aria-required": !o.optional, "aria-invalid": err ? true : undefined, "aria-describedby": err || o.help ? `fact-${k}-help` : undefined,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set({ [k]: e.target.value }),
    };
    return (
      <div className={c.field}>
        <label htmlFor={props.id}>{label}{o.optional && <i> optional</i>}</label>
        {o.rows ? <textarea rows={o.rows} {...props} /> : <input {...props} />}
        {err ? <small id={`fact-${k}-help`} className="field-error" role="alert">{err}</small> : o.help && <small id={`fact-${k}-help`}>{o.help}</small>}
      </div>
    );
  };

  function next(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    const first = Object.keys(bad)[0];
    if (!first) { onNext(); return; }
    document.getElementById(`fact-${first}`)?.focus();
  }

  return (
    <Sheet title="New campaign" actions={saved}>
      <ComposeSteps at={2} onGo={onBack} />
      <form className={c.desk} data-step="facts" onSubmit={next} noValidate>
        <section className={c.ask}>
          <h2>What should we know?</h2>
          <p>We filled in what we could. These answers decide who we find and what the email says.</p>
          <div className={c.fields}>
            <div className={c.pair}>
              {field("company", "Your company", "Acme", { max: 80 })}
              {field("sender", "Who signs it?", "First and last name", { max: 80 })}
            </div>
            {field("offer", "What do you offer?", "Online booking that texts patients a reminder.", { rows: 2, max: 1200 })}
            {goal === "raise" && field("amount", "How much are you raising?", "$1.5M", { max: 60, help: "Helps us find investors who write cheques that size. It stays out of the first email." })}
          </div>
          <div className={c.fields} data-next>
            {field("audience", "Who are they?", "Independent dental clinics", { rows: 2, max: 800, help: `${market ? `Where: ${market}. ` : ""}Say what makes a good match.` })}
            <div className={c.field}>
              <label htmlFor="fact-titles">Which job titles?</label>
              <input id="fact-titles" className="input" value={roles} maxLength={300} placeholder={q.titles} aria-required aria-invalid={tried && bad.titles ? true : undefined} aria-describedby={tried && bad.titles ? "fact-titles-help" : undefined}
                onChange={(e) => { setRoles(e.target.value); set({ titles: e.target.value.split(",").map((t) => t.trim().slice(0, 80)).filter(Boolean).slice(0, 8) }); }} />
              {tried && bad.titles && <small id="fact-titles-help" className="field-error" role="alert">{bad.titles}</small>}
            </div>
            <div className={c.field}>
              <span className={c.label} id="fact-size-label">How many people work there?</span>
              <div className={c.sizes} role="group" aria-labelledby="fact-size-label">
                {SIZES.map((x, i) => <button key={x} id={i ? undefined : "fact-size"} type="button" aria-pressed={sizes.includes(x)} onClick={() => toggle(x)}>{x}</button>)}
                <button type="button" aria-pressed={draft.size === ANY_SIZE} onClick={() => set({ size: draft.size === ANY_SIZE ? "" : ANY_SIZE })}>Any size</button>
              </div>
              {tried && bad.size && <small className="field-error" role="alert">{bad.size}</small>}
            </div>
          </div>
          <div className={c.fields} data-next>
            {field("problem", q.problem.label, q.problem.hint, { rows: 2, max: 800 })}
            <div className={c.field}>
              {field("proof", q.proof.label, q.proof.hint, { rows: 2, max: 800, off: draft.noProof, help: draft.noProof ? undefined : "We quote it word for word, and never add numbers of our own." })}
              {!q.proof.must && <label className={c.tick}><input type="checkbox" checked={draft.noProof} onChange={(e) => set({ noProof: e.target.checked, ...(e.target.checked ? { proof: "" } : {}) })} />We don’t have a number or a customer to mention yet</label>}
            </div>
            <div className={c.pair}>
              {field("examples", q.love.label, q.love.hint, { optional: true, max: 600 })}
              {field("avoid", "Who should we leave out?", q.avoid, { optional: true, max: 600 })}
            </div>
            <div className={c.next}>
              <button type="submit" className="btn btn-lg btn-primary">Read the email</button>
              <p role="status">{tried && Object.keys(bad).length > 0 ? `${Object.keys(bad).length} ${Object.keys(bad).length === 1 ? "answer" : "answers"} still missing.` : "Next, you read the first email."}</p>
            </div>
          </div>
        </section>
        <aside aria-label="The email so far">
          <div className={c.live}>
            <p><span>From</span>{draft.sender || "You"}</p>
            <p><span>Subject</span><b><MailText text={draft.subject} /></b></p>
            <div><MailText text={draft.body} /></div>
          </div>
          <p className={c.under}>{draft.own ? "This is the email you edited. It stays as you left it." : "It changes as you answer. The marked parts are written for each person."}</p>
        </aside>
      </form>
    </Sheet>
  );
}
