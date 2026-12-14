import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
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
          <div className={s.splitCopy}>
            <SectionHead eyebrow="Data Room" title={<>Send one link. <em>See who read it.</em></>} />
            <p className={s.body}>
              When an investor or buyer says &ldquo;send me more&rdquo;, you send a private room: your deck, numbers and documents.
              Each person gets their own link, and you see what they opened and which slides held them.
            </p>
            <ul className={s.ticks}>
              <li><Icon name="check" size="sm" />No deck yet? Answer ten questions and we build a clean one</li>
              <li><Icon name="check" size="sm" />Folders for financials, floor plans, legal, anything they ask for</li>
              <li><Icon name="check" size="sm" />Time on every file and slide, and a Slack alert when they open it</li>
              <li><Icon name="check" size="sm" />Revenue checked against Stripe, so the numbers aren&rsquo;t a claim</li>
            </ul>
            <Link href="/demo?note=I%20want%20to%20see%20the%20data%20room" className="btn btn-ghost">Request a data room demo <Icon name="arrow-right" size="xs" /></Link>
          </div>
          <div className={s.splitArt}><RoomArt /></div>
        </div>
      </div>
    </section>
  );
}
