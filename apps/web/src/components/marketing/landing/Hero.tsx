import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { backers } from "@/lib/proof";
import { ReachMarquee } from "./ReachMarquee";
import { WatchButton } from "@/components/Walkthrough";
import s from "./landing.module.css";

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={`container ${s.heroCopy}`}>
        {backers.length > 0 ? (
          <div className={s.backers}>
            <span>Backed by</span>
            {backers.map((b) => <img key={b.name} src={b.src} alt={b.name} height={16} />)}
          </div>
        ) : (
          <Link href="/demo" className={s.newPill}>
            <span className={s.newTag}>Invite-only</span>
            <span className={s.newText}>Set up with you on a 30-minute call</span>
            <ArrowIcon size={9} />
          </Link>
        )}

        <h1 className={`h-display ${s.heroTitle}`}>
          Reach investors and buyers on{" "}
          <span className={s.yes}>
            Autopilot.
            <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 13 C 70 4, 160 3, 297 9" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className={s.heroSub}>
          Tell FreshLien who you want to reach. Review the matches and emails, then approve your campaign. Autopilot sends and follows up for you.
        </p>

        <div className={s.heroActions}>
          <Link href="/demo" className={`btn btn-primary ${s.ctaBtn}`}>Book a demo <ArrowIcon size={11} /></Link>
          <Link href="#try" className={`btn btn-ghost ${s.ctaBtn}`}>Try it with your deck</Link>
        </div>

        <WatchButton />

        <ol className={s.workflow} aria-label="How Autopilot works">
          <li><span>1</span>Describe your goal</li>
          <li><span>2</span>Approve the plan</li>
          <li><span>3</span>Review replies</li>
        </ol>
      </div>

      <ReachMarquee />

    </section>
  );
}
