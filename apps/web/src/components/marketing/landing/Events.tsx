"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { events, showSlots } from "@/lib/proof";
import s from "./landing.module.css";

type Card = { tag: string; title: string; body: string; date?: string; cta: string; href: string; more: { label: string; href: string }; image?: string; slot?: boolean };

// Real events when there are some; until then, a dark card that books a call with the team.
const CARDS: Card[] = events.length
  ? events.map((e) => ({ tag: "Upcoming event", title: e.title, body: e.body, date: e.date, cta: "Register now", href: e.href, more: { label: "View more events", href: e.href }, image: e.image }))
  : [{
      tag: showSlots ? "Events · add them in lib/proof.ts" : "Talk to us",
      title: "Walk through your first campaign with us",
      body: "Thirty minutes with the team. Bring your deck or your deal; we'll set up the search together and you leave with a campaign ready to approve.",
      cta: "Book a call", href: "/book", more: { label: "Or start free on your own", href: "/signup" }, slot: showSlots,
    }];

export function Events() {
  const [i, setI] = useState(0);
  const c = CARDS[i];
  const many = CARDS.length > 1;
  return (
    <section className={s.section}>
      <div className={`container ${s.eventsWrap}`}>
        {many && <button type="button" className={s.roundArrow} aria-label="Previous" onClick={() => setI((i - 1 + CARDS.length) % CARDS.length)}><Icon name="chevron-left" size="md" /></button>}
        <div className={s.event} data-reveal>
          <div className={s.eventCopy}>
            <span className={`${s.eventTag} ${c.slot ? s.slotDark : ""}`}>{c.tag}</span>
            <h2 className={s.eventTitle}>{c.title}</h2>
            <p>{c.body}</p>
            {c.date && <span className={s.eventDate}><Icon name="calendar" size="sm" />{c.date}</span>}
            <div className={s.eventActions}>
              <Link href={c.href} className="btn btn-signal btn-lg">{c.cta}</Link>
              <Link href={c.more.href} className={s.eventMore}>{c.more.label} →</Link>
            </div>
          </div>
          <div className={s.poster} style={c.image ? { backgroundImage: `url(${c.image})` } : undefined} aria-hidden="true">
            {!c.image && (
              <div className={s.posterCal}>
                <span className="label-mono">30 min</span>
                <div className={s.posterGrid}>
                  {Array.from({ length: 28 }, (_, n) => <i key={n} data-on={n === 17} />)}
                </div>
                <span className={s.posterTime}><Icon name="video" size="sm" />Video call · your time zone</span>
              </div>
            )}
          </div>
        </div>
        {many && <button type="button" className={s.roundArrow} aria-label="Next" onClick={() => setI((i + 1) % CARDS.length)}><Icon name="chevron-right" size="md" /></button>}
      </div>
    </section>
  );
}
