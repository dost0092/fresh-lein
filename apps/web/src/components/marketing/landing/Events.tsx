"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { events, showSlots } from "@/lib/proof";
import s from "./landing.module.css";

type Card = { tag: string; title: string; body: string; date?: string; cta: string; href: string; more: { label: string; href: string }; image?: string; slot?: boolean };

// Real events when there are some; until then, a postcard that books a call with the team.
const CARDS: Card[] = events.length
  ? events.map((e) => ({ tag: "Upcoming event", title: e.title, body: e.body, date: e.date, cta: "Register now", href: e.href, more: { label: "View more events", href: e.href }, image: e.image }))
  : [{
      tag: showSlots ? "Events · add them in lib/proof.ts" : "A note from the team",
      title: "Walk through your first campaign with us",
      body: "Thirty minutes. Bring your deck or your deal; we'll set up the search together and you leave with a campaign ready to approve.",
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
        <div className={s.postcard} data-reveal>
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
          <div className={s.postSide} aria-hidden="true">
            {c.image ? (
              <div className={s.postImage} style={{ backgroundImage: `url(${c.image})` }} />
            ) : (
              <>
                <span className={s.postage}>
                  <span><b>30</b><small>min</small></span>
                </span>
                <span className={s.postmark}>FreshLien · by video · your time zone</span>
                <span className={s.postLines}><i /><i /><i /></span>
              </>
            )}
          </div>
        </div>
        {many && <button type="button" className={s.roundArrow} aria-label="Next" onClick={() => setI((i + 1) % CARDS.length)}><Icon name="chevron-right" size="md" /></button>}
      </div>
    </section>
  );
}
