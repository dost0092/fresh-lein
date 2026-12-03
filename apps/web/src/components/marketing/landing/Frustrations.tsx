"use client";

import { useRef } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import s from "./landing.module.css";

const CARDS: { icon: IconName; title: string; body: string }[] = [
  { icon: "file-sheet", title: "Stale lists", body: "Contacts bought once, bounced forever. FreshLien checks every email before it sends." },
  { icon: "pen", title: "Hours of cold emails", body: "Short, personal drafts for every person, written in your voice. You only approve." },
  { icon: "followup", title: "Forgetting to follow up", body: "Follow-ups go out on time with a new angle, and stop the moment someone replies." },
  { icon: "inbox", title: "Replies lost in the inbox", body: "Every reply sorted by intent. The people who said yes come first, answer drafted." },
  { icon: "target", title: "Wrong people, wrong stage", body: "Each match shows why it fits: stage, sector, market and past deals." },
  { icon: "shield", title: "Tools that send without asking", body: "Nothing goes out until you approve the list, the message and the budget." },
  { icon: "budget", title: "Surprise bills", body: "Hard daily caps per campaign that the agent can never go past. Pause any time." },
  { icon: "report", title: "No idea what worked", body: "Reply rates per campaign and per angle, and a PDF report in one click." },
];

export function Frustrations() {
  const track = useRef<HTMLDivElement>(null);
  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("article");
    el.scrollBy({ left: dir * ((card?.clientWidth ?? 280) + 16), behavior: "smooth" });
  };
  return (
    <section id="frustrations" className={s.section}>
      <div className="container">
        <div className={s.centerHead} data-reveal>
          <h2 className="h-section">Common frustrations, <em>solved.</em></h2>
          <p className={s.grey}>The slow, manual parts of outreach that FreshLien takes off your plate.</p>
        </div>
        <div className={s.slider}>
          <div className={s.sliderTrack} ref={track}>
            {CARDS.map((c) => (
              <article key={c.title} className={s.prob}>
                <Icon name={c.icon} size="lg" />
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </article>
            ))}
          </div>
          <div className={s.sliderNav}>
            <button type="button" className={s.squareArrow} aria-label="Previous" onClick={() => go(-1)}><Icon name="arrow-left" size="sm" /></button>
            <button type="button" className={s.squareArrow} aria-label="Next" onClick={() => go(1)}><Icon name="arrow-right" size="sm" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
