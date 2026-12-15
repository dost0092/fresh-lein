import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import story from "./story.module.css";
import s from "./landing.module.css";

// Sample viewers, labelled as an example: what the owner sees after sharing a room.
const VIEWERS = [
  { i: "MR", name: "Maya Rios", firm: "Fieldline Ventures", time: "14m 05s", when: "2 hours ago", pct: 100 },
  { i: "DK", name: "Daniel Koh", firm: "Angel investor", time: "7m 48s", when: "Yesterday", pct: 83 },
  { i: "LV", name: "Lena Voss", firm: "Harbor Seed", time: "1m 36s", when: "Dec 2", pct: 33 },
];
const SLIDES = [18, 26, 44, 38, 52, 96, 40, 30, 22, 64];

function RoomArt() {
  return (
    <div className={s.room} aria-hidden="true">
      <div className={s.roomHead}>
        <span className={s.roomName}><b>Seed round · Data room</b><small>Pitch deck · Financials · Product · Legal</small></span>
        <span className={s.windowTag}>Example</span>
      </div>
      <ul className={s.viewers}>
        {VIEWERS.map((v) => (
          <li key={v.name}>
            <i>{v.i}</i>
            <span><b>{v.name}</b><small>{v.firm}</small></span>
            <span className={s.vTime}>{v.time}</span>
            <span className={s.vPct} style={{ "--p": v.pct } as React.CSSProperties}>{v.pct}%</span>
            <span className={s.vWhen}>{v.when}</span>
          </li>
        ))}
      </ul>
      <div className={s.slideBarsWrap}>
        <p><b>Maya Rios</b> · time per slide, Seed deck v4</p>
        <div className={s.slideBarsArt}>{SLIDES.map((h, n) => <span key={n} data-top={h === 96 || undefined}><i style={{ height: `${h}%` }} /><small>{n + 1}</small></span>)}</div>
      </div>
      <div className={s.roomFoot}><Icon name="lock" size="xs" />One link per investor. Revoke it any time.</div>
    </div>
  );
}

export function DealRoomIntro() {
  return (
    <section id="data-room" className={`${s.section} ${s.band}`}>
      <div className="container">
        <div className={s.split} data-reveal>
          <div className={`${s.splitCopy} ${story.copy}`}>
            <SectionHead eyebrow="Data Room" title={<>One link for each reader. <em>See what they open.</em></>}
              sub="When an investor asks for more, share a private link to your deck, financials and supporting documents." />
            <ul className={story.notes}>
              <li><Icon name="folder" /><div><b>Keep the latest files together</b><p>Organize financials, floor plans and legal documents in folders. Build a deck from a few answers if you need one.</p></div></li>
              <li><Icon name="eye" /><div><b>See where a reader spent time</b><p>Check visits by link, then open a visit to see time spent on each file and slide.</p></div></li>
              <li><Icon name="shield" /><div><b>Back up your revenue figures</b><p>Connect Stripe to show verified revenue alongside your pitch.</p></div></li>
            </ul>
            <Link href="/demo?note=I%20want%20to%20see%20the%20data%20room" className="btn btn-ghost">Book a Data Room demo <Icon name="arrow-right" size="xs" /></Link>
          </div>
          <div className={s.splitArt}><RoomArt /></div>
        </div>
      </div>
    </section>
  );
}
