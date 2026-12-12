import { SectionHead } from "./SectionHead";
import { ProductTour } from "./ProductTour";
import s from "./autopilot.module.css";

// The live product tour sits here, under the promise it proves. It plays on sample data and says so.

export function Autopilot() {
  return (
    <section id="autopilot" className={s.section}>
      <div className="container">
        <SectionHead
          center
          eyebrow="Autopilot"
          title={<>Your outreach team, <em>already at work.</em></>}
          sub="Write one brief. It finds the people, writes to each one, follows up, and hands you only the replies worth answering."
        />

        <ProductTour />

        <div className={s.tiles} data-reveal-group>
          <article style={{ "--i": 0 } as React.CSSProperties}>
            <h3>Reads every profile first</h3>
            <p>It checks what each person backed, bought or posted, and opens with that, not a template.</p>
            <div className={s.mini}><span className={s.chip}>Backed 3 payments startups</span><span className={s.chip}>Writes about take rates</span><span className={s.chip}>Based in Austin</span></div>
          </article>
          <article style={{ "--i": 1 } as React.CSSProperties}>
            <h3>Follows up so you don&rsquo;t have to</h3>
            <p>Two short nudges, a few days apart. It stops the moment someone answers.</p>
            <ol className={s.timeline}><li><b>Day 1</b>First email</li><li><b>Day 4</b>A useful nudge</li><li><b>Day 9</b>Last, polite note</li></ol>
          </article>
          <article style={{ "--i": 2 } as React.CSSProperties}>
            <h3>Only the replies that matter</h3>
            <p>Interested, question, or not now. Out-of-office and unsubscribes never reach your inbox.</p>
            <div className={s.mini}><span className={s.tag} data-t="hot">Interested 11</span><span className={s.tag} data-t="q">Question 6</span><span className={s.tag}>Not now 10</span></div>
          </article>
        </div>
      </div>
    </section>
  );
}
