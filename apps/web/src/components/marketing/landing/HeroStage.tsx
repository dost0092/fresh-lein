"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { Person } from "@/components/ui/Identity";
import { letterSets } from "@/lib/letters";
import s from "./heroStage.module.css";

const SHOWN = ["customers", "sales", "fundraising", "real-estate"].map((id) => letterSets.find((x) => x.id === id)!);

/** The product on the front page: the people it found, and the email to each, approved one at a time. */
export function HeroStage() {
  const [which, setWhich] = useState(0);
  const [open, setOpen] = useState(0);
  const [approved, setApproved] = useState<ReadonlySet<number>>(new Set());
  // Counts approvals, so each one launches a fresh plane from the button.
  const [flight, setFlight] = useState(0);
  const set = SHOWN[which];
  const total = set.letters.length;
  const letter = set.letters[open];
  const first = letter.name.split(" ")[0];
  const finished = approved.size === total;

  function choose(i: number) { setWhich(i); setOpen(0); setApproved(new Set()); }
  function approve() {
    const done = new Set([...approved, open]);
    setApproved(done);
    setFlight((n) => n + 1);
    const rest = set.letters.map((_, i) => i).filter((i) => !done.has(i));
    const next = rest.find((i) => i > open) ?? rest[0];
    if (next !== undefined) setOpen(next);
  }

  return (
    <section className={s.stage} aria-label="Example campaign">
      <div className={s.top}>
        <div className={s.tabs} role="group" aria-label="Who to reach">
          {SHOWN.map((x, i) => <button key={x.id} type="button" aria-pressed={i === which} onClick={() => choose(i)}>{x.tab}</button>)}
        </div>
        <p className={s.brief}><b>Example</b> {set.brief}</p>
      </div>

      <div className={s.panel}>
        <ul className={s.people} key={set.id} aria-label="People found">
          {set.letters.map((l, i) => (
            <li key={l.name}>
              <button type="button" aria-pressed={i === open && !finished} aria-label={`${l.name}, ${l.org}${approved.has(i) ? ", approved" : ""}`} onClick={() => setOpen(i)} disabled={finished}>
                <Person name={l.name} size={34} />
                <span className={s.who}><b>{l.name}</b><small>{l.org}</small></span>
                {approved.has(i) && <span className={s.tick}><Icon name="check" size="sm" /></span>}
              </button>
            </li>
          ))}
        </ul>

        <div className={s.mail} aria-live="polite">
          {finished ? (
            <div className={s.done}>
              <h2>All {total} approved.</h2>
              <p>In your workspace they would go out now. Follow-ups stop when someone replies.</p>
              <button type="button" className="btn btn-ghost btn-lg" onClick={() => choose(which)}><Icon name="retry" size="sm" />Start again</button>
            </div>
          ) : (
            <>
              <div className={s.body} key={`${set.id}-${open}`}>
                <p className={s.to}><span>To</span> {letter.name}, {letter.role}</p>
                <p className={s.text}>{letter.draft}</p>
                <p className={s.why}><b>Why {first}</b>{letter.why} <span>{letter.source}</span></p>
              </div>
              <div className={s.bar}>
                {approved.has(open)
                  ? <span className={s.ok}><Icon name="check" size="sm" />Approved</span>
                  : <button type="button" className="btn btn-ask btn-lg" onClick={approve}><Icon name="check" size="sm" />Approve this email</button>}
                <span>{approved.size} of {total} approved</span>
              </div>
            </>
          )}
        </div>
      </div>
      {flight > 0 && (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={flight} className={s.flight} src="/hero/plane-1.webp" alt="" width={900} height={455} />
      )}
    </section>
  );
}
