import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { backers } from "@/lib/proof";
import { ReachMarquee } from "./ReachMarquee";
import s from "./landing.module.css";

// The reach behind every search. Published figures from our data partner.
const REACH = [
  { n: "80M+", label: "decision-makers" },
  { n: "105M+", label: "companies" },
  { n: "97%", label: "inbox rate" },
];

/** The promise, then the product itself: a real screen from the app, with a real reply floating over it. */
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
          <Link href="/signup" className={s.newPill}>
            <span className={s.newTag}>Free</span>
            <span className={s.newText}>Your first campaign is on us</span>
            <ArrowIcon size={9} />
          </Link>
        )}

        <h1 className={`h-display ${s.heroTitle}`}>
          Find the investors and buyers who say{" "}
          <span className={s.yes}>
            yes.
            <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 13 C 70 4, 160 3, 297 9" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className={s.heroSub}>
          Drop your deck. FreshLien finds the people who fit, writes to each one and brings you the replies.
        </p>

        <div className={s.heroActions}>
          <Link href="/signup" className={`btn btn-primary ${s.ctaBtn}`}>Start free <ArrowIcon size={11} /></Link>
          <Link href="#try" className={`btn btn-ghost ${s.ctaBtn}`}>Try it with your deck</Link>
        </div>

        <dl className={s.reachCard}>
          {REACH.map((r) => <div key={r.label}><dt>{r.label}</dt><dd className="tnum">{r.n}</dd></div>)}
        </dl>
      </div>

      <ReachMarquee />

      <div className={`container ${s.stageWrap}`}>
        <figure className={s.stage}>
          <div className={s.browser}>
            <div className={s.browserBar} aria-hidden="true">
              <span className={s.windowDots}><i /><i /><i /></span>
              <span className={s.browserUrl}><Icon name="lock" size="xs" />freshlien.com/app</span>
            </div>
            <img
              src="/product/canvas.webp"
              alt="The FreshLien canvas: a company brief on the left, 420 matching investors in the middle, and the first five people found on the right."
              width={2400} height={927} fetchPriority="high" decoding="async"
            />
          </div>
          <img
            className={s.stageReply}
            src="/product/reply.webp"
            alt="A reply in the inbox: an investor asks for the deck and times for a 30-minute call."
            width={1200} height={578} loading="lazy" decoding="async"
          />
          <figcaption className={s.stageCaption}>The real app, shown with sample data.</figcaption>
        </figure>
      </div>
    </section>
  );
}
