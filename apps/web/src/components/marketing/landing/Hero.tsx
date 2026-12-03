import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { DropZone } from "@/components/canvas/DropZone";
import { backers, showSlots } from "@/lib/proof";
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
            <div className={s.badge}>For founders, dealmakers and sales teams</div>
          )}
          <h1 className={`h-display ${s.heroTitle} fade-up`}>
            Find the people<br /><em>who say yes.</em>
          </h1>
          <p className={`${s.heroSub} fade-up`}>
            Raising a round, moving a property or landing your first customers: one agent finds who to talk to,
            writes to them, and brings you the replies.
          </p>
          <div className={`${s.heroActions} fade-up`}>
            <Link href="/signup" className="btn btn-signal btn-lg">Start free <ArrowIcon size={11} /></Link>
            <Link href="/book" className={s.textLink}>Book a call <ArrowIcon size={10} /></Link>
          </div>
          <ul className={s.heroFacts}>
            <li><b>100</b> people found free</li>
            <li><b>5</b> emails sent free</li>
            <li><b>0</b> sent without your approval</li>
          </ul>
        </div>
        <div className={`${s.heroDrop} fade-up`} id="start">
          <DropZone hero />
        </div>
      </div>
    </section>
  );
}
