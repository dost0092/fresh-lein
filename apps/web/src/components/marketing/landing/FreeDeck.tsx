import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { SectionHead } from "./SectionHead";
import story from "./story.module.css";
import s from "./landing.module.css";

import { ChartNoAxesCombined, PenLine, PanelsTopLeft } from "lucide-react";

const SCORES = [
  { label: "Story", v: 82 },
  { label: "Problem", v: 90 },
  { label: "Market", v: 64 },
  { label: "Traction", v: 71 },
  { label: "The ask", v: 48 },
];

function DeckArt() {
  return (
    <div className={s.deckArt} aria-hidden="true">
      <div className={s.slides}>
        <div className={`${s.slide} ${s.slideBack}`}>
          <span className={s.slideKicker}>Traction</span>
          <b>Revenue up 3.2× in twelve months</b>
          <span className={s.slideBars}>{[22, 30, 34, 45, 52, 61, 70, 86].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
        </div>
        <div className={`${s.slide} ${s.slideMid}`}>
          <span className={s.slideKicker}>Market</span>
          <b>A $4.1B market, still run on spreadsheets</b>
          <span className={s.slideRings}><i /><i /><i /></span>
        </div>
        <div className={`${s.slide} ${s.slideCover}`}>
          <span className={s.slideKicker}>Seed round · 2027</span>
          <b>Ledgerly</b>
          <small>Books that close themselves.</small>
        </div>
      </div>

      <div className={s.score}>
        <div className={s.scoreHead}><span>Deck score</span><span className={s.windowTag}>Example</span></div>
        <div className={s.scoreTotal}><b className="tnum">71</b><small>/ 100 · strong story, weak ask</small></div>
        <ul>
          {SCORES.map((x) => (
            <li key={x.label}>
              <span>{x.label}</span>
              <span className={s.scoreBar}><i style={{ width: `${x.v}%` }} data-low={x.v < 60} /></span>
              <b className="tnum">{x.v}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The free deck offer: score, fixes and a redesign before the first email goes out. */
export function FreeDeck() {
  return (
    <section id="deck" className={`${s.section} ${s.deckSection}`}>
      <div className="container">
        <div className={s.split} data-reveal>
          <div className={`${s.splitCopy} ${story.copy}`}>
            <SectionHead
              eyebrow="Free deck review"
              title={<>Your deck, through <em>an investor’s eyes.</em></>}
              sub="Send the deck you have. We’ll read it as a first-time investor would, then show you where the story gets hard to follow."
            />
            <ul className={story.notes}>
              <li><ChartNoAxesCombined /><div><b>Make the numbers easy to find</b><p>We flag missing context around market size, traction and how much you’re raising.</p></div></li>
              <li><PenLine /><div><b>Get notes on individual slides</b><p><q>Move the revenue chart to slide three. Put the last twelve months on the same axis.</q></p></div></li>
              <li><PanelsTopLeft /><div><b>Keep the redesigned deck</b><p>Our designer rebuilds the slides in your brand. They’re yours even if you never launch a campaign.</p></div></li>
            </ul>
            <div className={s.heroActions} style={{ justifyContent: "flex-start" }}>
              <Link href="/demo?note=I%20would%20like%20a%20deck%20review" className={`btn btn-primary ${s.ctaBtn}`}>Book a deck review <ArrowIcon size={11} /></Link>
              <Link href="#try" className={`btn btn-ghost ${s.ctaBtn}`}>Upload what you have</Link>
            </div>
            <p className={s.fine}>No credit card required.</p>
          </div>
          <div className={s.splitArt}><DeckArt /></div>
        </div>
      </div>
    </section>
  );
}
