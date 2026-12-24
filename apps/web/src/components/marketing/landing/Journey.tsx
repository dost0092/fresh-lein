"use client";

import { useEffect, useRef, useState } from "react";
import { Doorway } from "@/components/doors/Doorway";
import type { DoorName } from "@/lib/doorArt";
import s from "./journey.module.css";

// One door, from finding it to walking through it. The scene follows the scroll. The ids are linked from the menu.
const STEPS = [
  { id: "brief", title: "FreshLien reads your website.", body: "Paste the address. It works out what you sell and which businesses need it." },
  { id: "autopilot-step", title: "It writes to the person who decides.", body: "One short email about their work. You read it before anything is sent." },
  { id: "replies", title: "They write back.", body: "Follow-ups stop. The reply is in your inbox with an answer ready for you to check." },
  { id: "pipeline", title: "You’re on a call.", body: "They pick a time from your booking link. Pipeline shows every conversation and what comes next." },
];
const STREET: DoorName[] = ["azure", "oak", "navy", "pink", "lagoon", "signal", "mint", "ruby", "teal"];
const THEIRS = 4;

export function Journey() {
  const [at, setAt] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    let watch: IntersectionObserver;
    const narrow = matchMedia("(max-width: 860px)");
    const start = () => {
      watch?.disconnect();
      // The step crossing this line is the one on stage: the middle, or below the pinned scene on a phone.
      const line = narrow.matches ? 72 : 52;
      watch = new IntersectionObserver(seen => { for (const e of seen) if (e.isIntersecting) setAt(items.indexOf(e.target as HTMLElement)); }, { rootMargin: `-${line}% 0px -${99 - line}% 0px` });
      items.forEach(el => watch.observe(el));
    };
    start();
    narrow.addEventListener("change", start);
    return () => { watch.disconnect(); narrow.removeEventListener("change", start); };
  }, []);

  return (
    <div className={s.journey}>
      <div className={s.stage} data-at={at} aria-hidden="true">
        <div className={s.street}>
          {STREET.map((door, i) => i === THEIRS
            ? <Doorway key={door} door={door} open={at === 3}>
                <div className={s.slip}><small>Example</small><b>Tuesday, 10:00</b><p>Call with Daniel Okafor, practice manager</p></div>
              </Doorway>
            : <Doorway key={door} door={door} />)}
        </div>
        <p className={s.address}><i />northstar.example</p>
        <div className={`${s.paper} ${s.out}`}><small>Example email</small><p>Hi Daniel, who looks after missed appointments at your clinic? Northstar texts each patient the day before.</p><p>Could I show you?</p></div>
        <div className={`${s.paper} ${s.back}`}><small>Example reply</small><p>That would be me. Happy to take a look next week.</p></div>
      </div>
      <ol className={s.steps} ref={list}>
        {STEPS.map((step, i) => (
          <li key={step.id} id={step.id} data-on={i === at || undefined}>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
