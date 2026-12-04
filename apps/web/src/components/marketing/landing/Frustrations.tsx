"use client";

import { useRef } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// Before and after: the chore as it is today, and what FreshLien does instead.
const CARDS: { icon: IconName; before: string; after: string }[] = [
  { icon: "file-sheet", before: "Buying a list that bounces", after: "Every email is checked before it's used, so your domain stays clean." },
  { icon: "pen", before: "Writing 50 cold emails by hand", after: "A short, personal draft for every person, in your voice. You only approve." },
  { icon: "followup", before: "Forgetting to follow up", after: "Follow-ups go out on time with a new angle, and stop when someone replies." },
  { icon: "inbox", before: "Replies buried in your inbox", after: "Sorted by intent. The people who said yes come first, answer drafted." },
  { icon: "target", before: "Pitching the wrong stage", after: "Each match shows why it fits: stage, sector, market and past deals." },
  { icon: "shield", before: "Tools that send without asking", after: "Nothing goes out until you approve the list, the message and the budget." },
  { icon: "budget", before: "A bill you didn't expect", after: "Hard daily caps per campaign that the agent can never go past." },
  { icon: "report", before: "Guessing what worked", after: "Reply rates per campaign and per angle, and a PDF report in one click." },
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
        <SectionHead n="04" label="Why FreshLien" title={<>The chores we <em>took away</em></>}>
          <div className={s.sliderNav}>
            <button type="button" className={s.squareArrow} aria-label="Previous" onClick={() => go(-1)}><Icon name="arrow-left" size="sm" /></button>
            <button type="button" className={s.squareArrow} aria-label="Next" onClick={() => go(1)}><Icon name="arrow-right" size="sm" /></button>
          </div>
        </SectionHead>
        <div className={s.sliderTrack} ref={track}>
          {CARDS.map((c) => (
            <article key={c.before} className={s.prob}>
              <Icon name={c.icon} size="lg" />
              <h3><s>{c.before}</s></h3>
              <p><span className={s.probWith}>With FreshLien</span>{c.after}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
