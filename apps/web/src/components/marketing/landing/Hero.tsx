import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { DropZone } from "@/components/canvas/DropZone";
import { backers, showSlots } from "@/lib/proof";
import { Icon } from "@/components/Icon";
import s from "./landing.module.css";

/** Two columns: the promise on the left, the drop card on the right so anyone can start now. */
export function Hero() {
  return (
    <section className={s.hero}>
      <div className={s.heroBg} aria-hidden="true" />
      <div className={`container ${s.heroGrid}`}>
        <div className={s.heroCopy}>
          {backers.length > 0 ? (
            <div className={s.badge}>
              <span>Backed by</span>
              {backers.map((b) => <img key={b.name} src={b.src} alt={b.name} height={16} />)}
            </div>
          ) : showSlots ? (
            <div className={`${s.badge} ${s.slot}`}>Backed by · add logos in lib/proof.ts</div>
          ) : (
            <div className={s.badge}><i />For founders, dealmakers and sales teams</div>
          )}
          <h1 className={`h-display ${s.heroTitle} fade-up`}>
            Find the people<br />who say <mark className={s.mark}>yes.</mark>
          </h1>
          <p className={`${s.heroSub} fade-up`}>
            Raising a round, moving a property or landing your first customers: one agent finds who to talk to,
            writes to them, and brings you the replies.
          </p>
          <div className={`${s.heroActions} fade-up`}>
            <Link href="/signup" className="btn btn-signal btn-lg">Start free <ArrowIcon size={11} /></Link>
            <Link href="/book" className={`btn btn-primary btn-lg ${s.bookBtn}`}><Icon name="calendar" size="sm" />Book a call</Link>
          </div>
          <p className={s.bookNote}>Prefer to talk first? A free 30-minute call with the team, at a time that suits you.</p>
          <dl className={s.receipt}>
            <div><dt>Found</dt><dd>100</dd></div>
            <div><dt>Emailed</dt><dd>5</dd></div>
            <div><dt>Cost</dt><dd>$0</dd></div>
            <div><dt>Sent without you</dt><dd>0</dd></div>
          </dl>
        </div>
        <div className={`${s.heroDrop} fade-up`} id="start">
          <DropZone hero />
        </div>
      </div>
    </section>
  );
}
