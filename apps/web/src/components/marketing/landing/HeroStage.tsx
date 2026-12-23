"use client";

import { useEffect, useRef, useState } from "react";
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

/**
 * The three jobs, side by side, and each one ends in a yes. The open one shows the email that went
 * out and the reply. On a wide screen they take turns until someone picks one or presses pause.
 */
export function HeroStage() {
  const [open, setOpen] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(true);
  const stage = useRef<HTMLElement>(null);

  useEffect(() => {
    // Taking turns moves the page on a phone, and motion is off for people who asked for less.
    const wide = matchMedia("(min-width: 901px) and (prefers-reduced-motion: no-preference)");
    const sync = () => setPlaying(wide.matches);
    sync();
    wide.addEventListener("change", sync);
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: .4 });
    if (stage.current) watch.observe(stage.current);
    return () => { wide.removeEventListener("change", sync); watch.disconnect(); };
  }, []);

  return (
    <section ref={stage} className={s.stage} aria-label="Example emails and replies" data-hold={!seen || undefined}>
      {EXCHANGES.map((x, i) => (
        <article key={x.id} className={s.panel} data-open={i === open || undefined}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/photos/yes-${x.id}.webp`} alt="" width={1800} height={1200} fetchPriority={i === 0 ? "high" : undefined} />
          <h2>
            <button type="button" aria-expanded={i === open} aria-controls={`yes-${x.id}`} onClick={() => { setOpen(i); setPlaying(false); }}>
              <span>{x.job}</span>
              <strong aria-hidden>{x.yes}</strong>
            </button>
          </h2>
          {i === open && playing && (
            <button type="button" className={s.pause} onClick={() => setPlaying(false)} aria-label="Stop the examples taking turns">
              <Icon name="pause" size="sm" />
              <i onAnimationEnd={() => setOpen((open + 1) % EXCHANGES.length)} />
            </button>
          )}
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
