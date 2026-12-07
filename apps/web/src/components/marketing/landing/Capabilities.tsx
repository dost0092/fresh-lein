"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

type Stop = { id: string; label: string; title: string; body: string; points: string[]; href: string; src: string; h: number; alt: string };

// Real screens from the app, with sample data. Every image is 2400 × h.
const STOPS: Stop[] = [
  {
    id: "inbox", label: "Inbox", title: "Replies sorted, answers drafted.",
    body: "Every reply lands in one inbox, tagged by intent. The agent drafts your answer with the whole thread in mind; you read it and press send.",
    points: ["Interested, question, not now", "Drafts in your voice", "Stage and notes per lead"],
    href: "/app/inbox", src: "/product/inbox.webp", h: 1300,
    alt: "The inbox: replies from investors and buyers tagged Interested, Question and Not now, with one open on the right.",
  },
  {
    id: "campaigns", label: "Campaigns", title: "Every campaign, with a hard cap.",
    body: "See what each campaign has sent, who replied and what it costs per day. Pause or resume with one click. The agent can never spend past the cap you set.",
    points: ["Daily budget per campaign", "Reply rate and interest", "Pause any time"],
    href: "/app/campaigns", src: "/product/campaigns.webp", h: 1300,
    alt: "The campaigns table: three campaigns with status, daily budget, people contacted, reply rate and interested count.",
  },
  {
    id: "pitch", label: "Pitch lab", title: "Know what works this week.",
    body: "Emails sent, replies and interest over time, compared with the period before. Find the angle that gets answers and drop the one that doesn't.",
    points: ["7, 14 or 30 days", "Funnel from contacted to interested", "Report in one click"],
    href: "/app/analytics", src: "/product/analytics.webp", h: 1300,
    alt: "Pitch lab: emails sent, replies, reply rate and interested, with a 14-day chart.",
  },
  {
    id: "leads", label: "Hot leads", title: "The people to call first.",
    body: "Everyone who said yes or asked a question, in one list with their company and campaign. Open the thread or export the list whenever you like.",
    points: ["Only warm replies", "Export to CSV", "One click to the thread"],
    href: "/app/leads", src: "/product/leads.webp", h: 1300,
    alt: "Hot leads: three people who replied, with company, campaign, status and last activity.",
  },
];

/** A tour of the real product: pick a screen on the left, see it large on the right. */
export function Capabilities() {
  const [i, setI] = useState(0);
  const t = STOPS[i];

  function onKey(e: React.KeyboardEvent, n: number) {
    const d = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (n + d + STOPS.length) % STOPS.length;
    setI(next);
    document.getElementById(`tour-tab-${STOPS[next].id}`)?.focus();
  }

  return (
    <section id="product" className={s.section}>
      <div className="container">
        <SectionHead
          eyebrow="Product"
          title={<>Everything after the first hello, <em>in one place.</em></>}
          sub="Not a mock-up. These are the screens you work in, shown with sample data."
        />

        <div className={s.tour} data-reveal>
          <div className={s.tourList} role="tablist" aria-label="Product screens" aria-orientation="vertical">
            {STOPS.map((x, n) => (
              <button
                key={x.id} id={`tour-tab-${x.id}`} type="button" role="tab"
                aria-selected={n === i} aria-controls="tour-panel" tabIndex={n === i ? 0 : -1}
                data-on={n === i} className={s.tourItem}
                onClick={() => setI(n)} onKeyDown={(e) => onKey(e, n)}
              >
                <span className={s.tourLabel}>{x.label}</span>
                <span className={s.tourTitle}>{x.title}</span>
                <span className={s.tourBody}>{x.body}</span>
              </button>
            ))}
          </div>

          <div className={s.tourShot} id="tour-panel" role="tabpanel" aria-labelledby={`tour-tab-${t.id}`}>
            <div className={s.browser}>
              <div className={s.browserBar} aria-hidden="true">
                <span className={s.windowDots}><i /><i /><i /></span>
                <span className={s.browserUrl}><Icon name="lock" size="xs" />freshlien.com{t.href}</span>
              </div>
              <div className={s.tourFrame}>
                {STOPS.map((x, n) => (
                  <img key={x.id} src={x.src} alt={n === i ? x.alt : ""} aria-hidden={n !== i} width={2400} height={x.h} loading="lazy" decoding="async" data-on={n === i} />
                ))}
              </div>
            </div>
            <div className={s.tourMeta}>
              <ul>{t.points.map((p) => <li key={p}><Icon name="check" size="xs" />{p}</li>)}</ul>
              <Link href={t.href} className={s.textLink}>Open {t.label} <Icon name="arrow-right" size="xs" /></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
