"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { ACTIVE_BOARD } from "@/components/canvas/DropZone";
import { initials } from "@/components/canvas/state";
import { prefillBooking } from "@/lib/booking";
import type { Board } from "@/lib/types";
import { useWorkspace } from "@/lib/workspace";
import s from "./preview.module.css";

const SHOW = 8;

/** The plan the front-page reader built, shown without an account. Launching it starts with a call. */
export function Preview() {
  const ws = useWorkspace();
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    try { setActive(localStorage.getItem(ACTIVE_BOARD)); } catch { /* storage unavailable */ }
  }, []);

  if (!ws.ready) return <div className={s.wrap} aria-busy="true" />;
  const board = ws.boards.find((b) => b.id === active) ?? ws.boards[0];

  if (!board) {
    return (
      <div className={s.wrap}>
        <div className={s.empty}>
          <span className="eyebrow-brand">Free preview</span>
          <h1 className="h-display">No preview yet.</h1>
          <p className="lead">Drop a pitch deck, a listing or your website on the front page. In about a minute you’ll see who we’d reach and what we’d say.</p>
          <Link href="/#try" className="btn btn-primary">Try it on your deck <ArrowIcon size={11} /></Link>
        </div>
      </div>
    );
  }

  const p = board.proposal;
  const who = board.asset.company || p.name;
  const people = board.deals.slice(0, SHOW).map((d) => d.person);
  const more = Math.max(0, board.matched - people.length);
  const tags = [...p.targetTitles.slice(0, 4), ...p.targetIndustries.slice(0, 3), ...p.locations.slice(0, 3)];

  return (
    <div className={s.wrap}>
      <header className={s.head}>
        <span className="eyebrow-brand">Your free preview · nothing was sent</span>
        <h1 className="h-display">Here’s who we’d reach{who ? <> for <span className="serif">{who}</span></> : null}.</h1>
        <p className="lead">{p.audienceSummary}</p>
        {tags.length > 0 && <ul className={s.tags}>{tags.map((t) => <li key={t}>{t}</li>)}</ul>}
      </header>

      <div className={s.grid}>
        <section className={s.card} aria-labelledby="pv-people">
          <div className={s.cardHead}>
            <h2 id="pv-people">The people</h2>
            <span className={s.count}>{board.matched.toLocaleString()} matched</span>
          </div>
          <ul className={s.people}>
            {people.map((x, i) => (
              <li key={`${x.name}-${i}`}>
                <span className={s.avatar} aria-hidden="true">{initials(x.name)}</span>
                <span className={s.who}>
                  <b>{x.name}</b>
                  <small>{[x.title, x.company].filter(Boolean).join(" · ")}{x.location ? ` · ${x.location}` : ""}</small>
                </span>
              </li>
            ))}
          </ul>
          <p className={s.foot}>
            {more > 0 ? `${more.toLocaleString()} more like them. ` : ""}
            {board.demo ? "These are example matches; live ones come after your call." : "Emails are found and checked once you launch."}
          </p>
        </section>

        <div className={s.side}>
          {p.sampleFirstEmail && (
            <section className={s.card} aria-labelledby="pv-email">
              <div className={s.cardHead}><h2 id="pv-email">The first email</h2><span className={s.count}>signed by you</span></div>
              <p className={s.subject}>{p.sampleFirstEmail.subject}</p>
              <p className={s.body}>{p.sampleFirstEmail.body}</p>
            </section>
          )}
          {p.emailPlan.length > 0 && (
            <section className={s.card} aria-labelledby="pv-plan">
              <div className={s.cardHead}><h2 id="pv-plan">Follow-ups</h2><span className={s.count}>stops when they reply</span></div>
              <ol className={s.plan}>
                {p.emailPlan.map((e) => <li key={`${e.day}-${e.angle}`}><b>Day {e.day}</b><span>{e.angle}</span></li>)}
              </ol>
            </section>
          )}
        </div>
      </div>

      <section className={s.cta}>
        <div>
          <h2 className="h-section">Launch it with us.</h2>
          <p>FreshLien is invite-only. On a 30-minute call we check this list and the emails with you, then switch it on. Your first 100 emails are free.</p>
        </div>
        <div className={s.ctaActions}>
          <Link href="/book" onClick={() => prefillBooking({ note: summary(board) })} className="btn btn-primary">Book a call to launch this <ArrowIcon size={11} /></Link>
          <Link href="/#try" className="btn btn-ghost"><Icon name="retry" size="sm" />Try another</Link>
        </div>
      </section>
    </div>
  );
}

/** What the booking note says, so the call starts from this plan. */
function summary(b: Board) {
  const p = b.proposal;
  return [`From my free preview: ${p.name}.`, p.audienceSummary, `${b.matched.toLocaleString()} people matched.`].filter(Boolean).join(" ").slice(0, 1500);
}
