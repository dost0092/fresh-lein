"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import s from "./hero.module.css";

// An example board, played out: the deck is read, people are found, drafts are approved and
// sent, and a reply lands. Sample people only — it shows the product, it isn't a customer.
const PEOPLE = [
  { initials: "AR", name: "Alex Rivera", role: "Partner · Northgate Seed", fit: 94 },
  { initials: "JM", name: "Jordan Miles", role: "Principal · Miles Family Office", fit: 91 },
  { initials: "SO", name: "Sam Okafor", role: "Angel investor · Robotics", fit: 88 },
  { initials: "RC", name: "Riley Chen", role: "Associate · Brickline Ventures", fit: 86 },
];
const STATUS = ["Found", "Drafted", "Approved", "Sent"] as const;
const LAST = 5; // 0 read · 1 found · 2 drafted · 3 approved · 4 sent · 5 replied

export function HeroPreview() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStage(LAST); return; }
    let t: number;
    const tick = (n: number) => {
      setStage(n);
      t = window.setTimeout(() => tick(n >= LAST ? 0 : n + 1), n === LAST ? 5200 : n === 0 ? 1400 : 1700);
    };
    tick(0);
    return () => window.clearTimeout(t);
  }, []);

  const status = (i: number) => {
    if (i === 1 && stage >= 5) return "Replied";
    if (stage < 1) return null;
    return STATUS[Math.min(stage - 1, 3)];
  };

  return (
    <figure className={s.win} aria-label="Example: what you get after you drop a deck">
      <div className={s.chrome}>
        <span className={s.lights}><i /><i /><i /></span>
        <span className={s.crumb}>Canvas <Icon name="chevron-right" size="xs" /> Acme Robotics</span>
        <span className={s.example}>Example</span>
      </div>

      <div className={s.body}>
        <div className={s.top}>
          <div className={s.deck}>
            <span className={s.eyebrow}><Icon name="file" size="xs" />Deck</span>
            <strong>Acme Robotics</strong>
            <span className={s.meta}>acme-seed.pdf · 12 slides</span>
            <span className={s.facts}><em>Seed</em><em>$2M</em><em>Robotics</em></span>
          </div>
          <svg className={s.wire} viewBox="0 0 40 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 C 20 10, 20 10, 40 10" /></svg>
          <div className={s.radar} data-on={stage >= 1}>
            <span className={s.eyebrow}><Icon name="radar" size="xs" />Live search</span>
            <strong className="num">{stage >= 1 ? "420" : "···"}</strong>
            <span className={s.meta}>{stage >= 1 ? "people match · US, UK" : "reading the deck"}</span>
          </div>
        </div>

        <ul className={s.people}>
          {PEOPLE.map((p, i) => {
            const st = status(i);
            return (
              <li key={p.name} data-in={stage >= 1} style={{ transitionDelay: stage >= 1 && stage < 2 ? `${i * 90}ms` : "0ms" }}>
                <span className={s.avatar}>{p.initials}</span>
                <span className={s.who}><strong>{p.name}</strong><small>{p.role}</small></span>
                <span className={`num ${s.fit}`}>{p.fit}%</span>
                {st && <span className={s.status} data-s={st}>{st === "Replied" && <i />}{st}</span>}
              </li>
            );
          })}
        </ul>

        {stage >= 5 ? (
          <div className={s.reply} key="reply">
            <span className={s.avatar}>JM</span>
            <span className={s.replyText}>
              <strong>Jordan Miles replied <small>just now · Inbox</small></strong>
              <span>This is in our range. Free Thursday at 3 to talk?</span>
            </span>
          </div>
        ) : (
          <div className={s.replyWait} key="wait">
            <Icon name="inbox" size="sm" />{stage >= 4 ? "Watching for replies…" : "Replies land here, in your inbox"}
          </div>
        )}

        <div className={s.bar}>
          <span><Icon name="shield" size="xs" />{stage >= 3 ? "Approved by you" : "Waiting for your approval"}</span>
          <span className="num">{stage >= 4 ? "4 sent" : stage >= 2 ? "4 drafts" : "0 drafts"} · 2 follow-ups set</span>
        </div>
      </div>
    </figure>
  );
}
