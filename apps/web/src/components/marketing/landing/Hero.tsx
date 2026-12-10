import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { backers } from "@/lib/proof";
import { ReachMarquee } from "./ReachMarquee";
import { RotatingWord } from "./RotatingWord";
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
            <span className={s.newText}>100 emails free, no card</span>
            <ArrowIcon size={9} />
          </Link>
        )}

        <h1 className={`h-display ${s.heroTitle}`}>
          Wake up to replies from{" "}
          <span className={s.yes}>
            <RotatingWord words={["investors.", "buyers.", "partners.", "customers."]} />
            <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
              <path d="M3 13 C 70 4, 160 3, 297 9" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            </svg>
          </span>
        </h1>
        <p className={s.heroSub}>
          Give us your website. FreshLien finds the people who fit, writes to each one the way you would, and follows up until they answer. You take the calls.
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

    </section>
  );
}
