"use client";

import { useState } from "react";
import { FREE_EMAILS } from "@/lib/plans";
import s from "./letterbox.module.css";

type Letter = { to: string; subject: string; lines: string[] };

/** Nothing goes through the door until you say so. Approve the example and the letter drops in. */
export function Letterbox({ letters }: { letters: Letter[] }) {
  const [at, setAt] = useState(0);
  const [sent, setSent] = useState(false);
  const letter = letters[at];
  return (
    <section data-flush id="compare" className={s.box}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className={s.door}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/photos/doors/letterbox.webp" alt="" width={1271} height={1193} loading="lazy" />
        <div className={s.drop}>
          <article key={at} className={s.letter} data-sent={sent || undefined} aria-label="Example email" aria-hidden={sent || undefined}>
            <p className={s.to}>To: {letter.to}</p>
            <h3>{letter.subject}</h3>
            {letter.lines.map(line => <p key={line}>{line}</p>)}
          </article>
        </div>
      </div>
      <div className={s.copy}>
        <h2 className="h-section">Nothing goes out until you say yes.</h2>
        <p>Check the list of people, read the first email and change what you like. Then FreshLien sends at the daily pace you set, follows up, and stops when someone replies.</p>
        <p>Your first {FREE_EMAILS} emails are free.</p>
        <div className={s.act}>
          {sent
            ? <button type="button" className={s.next} onClick={() => { setAt((at + 1) % letters.length); setSent(false); }}>Read the next one</button>
            : <button type="button" className={s.approve} onClick={() => setSent(true)}>Approve this email</button>}
          <span role="status">{sent ? "Approved. It’s through the door." : "Try it on this example."}</span>
        </div>
      </div>
    </section>
  );
}
