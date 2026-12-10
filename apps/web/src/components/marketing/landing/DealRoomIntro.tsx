import Link from "next/link";
import { Icon } from "@/components/Icon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

/** An example Deal Room, clearly labelled: the deck's claims, each read from its source. */
function SealedDoc() {
  return (
    <div className={s.room} aria-hidden="true">
      <div className={s.roomHead}>
        <span className={s.roomName}><b>Acme Robotics</b><small>Seed round</small></span>
        <span className={s.windowTag}>Example</span>
      </div>
      <ul className={s.roomRows}>
        <li><span className={s.roomCheck}><Icon name="check" size="xs" /></span><span>Monthly revenue</span><b className="tnum">$42,180</b><em>Stripe</em></li>
        <li><span className={s.roomCheck}><Icon name="check" size="xs" /></span><span>Paying customers</span><b className="tnum">27</b><em>Stripe</em></li>
        <li><span className={s.roomCheck}><Icon name="check" size="xs" /></span><span>Releases this year</span><b className="tnum">38</b><em>GitHub</em></li>
        <li><span className={s.roomFile}><Icon name="file" size="xs" /></span><span>Pitch deck</span><b>12 slides</b><em>PDF</em></li>
      </ul>
      <div className={s.roomFoot}><Icon name="lock" size="xs" />Read-only link. Numbers can’t be edited after sealing.</div>
    </div>
  );
}

export function DealRoomIntro() {
  return (
    <section className={`${s.section} ${s.band}`}>
      <div className="container">
        <div className={s.split} data-reveal>
          <div className={s.splitCopy}>
            <SectionHead eyebrow="Deal Room" title={<>Show the numbers. <em>Skip the doubt.</em></>} />
            <p className={s.body}>
              Every investor asks the same thing on the first call: are these numbers real? Connect Stripe and GitHub
              with read-only access, and send one link that answers it before they ask.
            </p>
            <ul className={s.ticks}>
              <li><Icon name="check" size="sm" />Revenue and customers read straight from Stripe</li>
              <li><Icon name="check" size="sm" />Sealed, so nothing can be edited after you share it</li>
              <li><Icon name="check" size="sm" />Goes out with every investor reply, automatically</li>
            </ul>
            <Link href="/app/room" className="btn btn-ghost">Build your Deal Room <Icon name="arrow-right" size="xs" /></Link>
          </div>
          <div className={s.splitArt}><SealedDoc /></div>
        </div>
      </div>
    </section>
  );
}
