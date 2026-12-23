"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import s from "./heroStage.module.css";

type Exchange = { id: string; job: string; to: string; role: string; why: string; source: string; ask: string; yes: string; rest: string };

// Made-up people and emails. The page labels them "Example".
const EXCHANGES: Exchange[] = [
  {
    id: "customers", job: "Customers", to: "Tasha Reed", role: "Owner, Reed & Co Salon",
    why: "Clients can only book by phone", source: "Salon website",
    ask: "Hi Tasha, your site asks clients to call to book. How many calls do you miss while you’re with someone? We text them back.",
    yes: "Yes, too many.", rest: "Can you show me on Thursday?",
  },
  {
    id: "investors", job: "Investors", to: "Sam Castell", role: "Principal, Fieldhouse",
    why: "Wrote about vertical data companies in March", source: "Fund blog",
    ask: "Hi Sam, your piece on vertical data companies describes what we’re building for real estate. Could I send the deck?",
    yes: "Yes, send it.", rest: "We’re looking at two in this space.",
  },
  {
    id: "property", job: "Property buyers", to: "Dana Brooks", role: "Owner, Bayline Properties",
    why: "Bought a building six blocks away in May", source: "County records",
    ask: "Hi Dana, a 12-unit building is for sale six blocks from the one you bought in May. Fully leased. Want the rent roll?",
    yes: "Yes, please.", rest: "Add the asking price too.",
  },
];

/** The three jobs, side by side. The open one shows the email that went out and the yes that came back. */
export function HeroStage() {
  const [open, setOpen] = useState(0);
  return (
    <section className={s.stage} aria-label="Example emails and replies">
      {EXCHANGES.map((x, i) => (
        <article key={x.id} className={s.panel} data-open={i === open || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/photos/yes-${x.id}.webp`} alt="" width={1800} height={1200} fetchPriority={i === 0 ? "high" : undefined} />
          <h2>
            <button type="button" aria-expanded={i === open} aria-controls={`yes-${x.id}`} onClick={() => setOpen(i)}>
              {x.job}<Icon name="plus" size="md" />
            </button>
          </h2>
          <div id={`yes-${x.id}`} className={s.talk} hidden={i !== open}>
            <div className={s.ask}>
              <p className={s.to}><b>To {x.to}</b> <i>{x.role}</i><span>Example</span></p>
              <p>{x.ask}</p>
              <p className={s.why}><Icon name="search" size="sm" /><b>{x.why} <span>{x.source}</span></b></p>
            </div>
            <div className={s.reply}>
              <p><strong>{x.yes}</strong> {x.rest}</p>
              <small>{x.to.split(" ")[0]} replied</small>
            </div>
          </div>
        </article>
      ))}
    </section>
  );
}
