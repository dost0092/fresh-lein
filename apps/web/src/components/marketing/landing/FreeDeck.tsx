import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// What a founder gets back from one upload. Scores in the art are an example, labelled as such.
const GETS = [
  { title: "Where investors stop reading", body: "We go slide by slide and mark the one where a partner closes the tab, and why. Usually it's the ask, or a market slide with no number on it." },
  { title: "What to change, in plain words", body: "\u201CMove traction to slide 3.\u201D \u201CCut the team slide to four faces.\u201D Short notes you can fix in an afternoon." },
  { title: "A redesigned deck, yours to keep", body: "Our designer rebuilds it in your brand, ready to send. If you never run a campaign with us, you still keep it." },
];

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
          <div className={s.splitCopy}>
            <SectionHead
              eyebrow="Free for founders"
              title={<>Send us your deck. <em>Get back a better one.</em></>}
              sub="Most investors give a deck under three minutes. Before we write to any of them, we make sure yours holds up."
            />
            <ol className={s.gets}>
              {GETS.map((g, i) => (
                <li key={g.title}><span>{i + 1}</span><div><b>{g.title}</b><p>{g.body}</p></div></li>
              ))}
            </ol>
            <div className={s.heroActions} style={{ justifyContent: "flex-start" }}>
              <Link href="/book" className={`btn btn-primary ${s.ctaBtn}`}>Get your free deck <ArrowIcon size={11} /></Link>
              <Link href="#try" className={`btn btn-ghost ${s.ctaBtn}`}>Upload what you have</Link>
            </div>
            <p className={s.fine}>No card needed. You keep the deck, whether you run a campaign or not.</p>
          </div>
          <div className={s.splitArt}><DeckArt /></div>
        </div>
      </div>
    </section>
  );
}
