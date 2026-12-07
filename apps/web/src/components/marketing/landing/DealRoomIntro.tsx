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
            <SectionHead eyebrow="New · Deal Room" title="Prove your numbers before the first call." />
            <p className={s.body}>
              Connect Stripe with a read-only key and your GitHub repo. FreshLien checks your revenue and shipping
              against your deck and seals it into one read-only link.
            </p>
            <ul className={s.ticks}>
              <li><Icon name="check" size="sm" />Read-only keys, never a secret key</li>
              <li><Icon name="check" size="sm" />Every number shows where it came from</li>
              <li><Icon name="check" size="sm" />Attach it to every investor email</li>
            </ul>
            <Link href="/app/room" className="btn btn-ghost">Build your Deal Room <Icon name="arrow-right" size="xs" /></Link>
          </div>
          <div className={s.splitArt}><SealedDoc /></div>
        </div>
      </div>
    </section>
  );
}
