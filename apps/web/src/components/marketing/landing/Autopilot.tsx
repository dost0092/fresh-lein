import { SectionHead } from "./SectionHead";
import s from "./autopilot.module.css";

// A coded picture of the product at work. Names and firms are made up and the window says so.
const ROWS = [
  { i: "MR", name: "Maya Rios", role: "Partner", firm: "Fieldline Ventures", fit: 96, status: "replied", step: "Replied · wants a call" },
  { i: "DK", name: "Daniel Koh", role: "Angel investor", firm: "Ex-founder, payments", fit: 93, status: "opened", step: "Follow-up 2 · Thu" },
  { i: "LV", name: "Lena Voss", role: "Principal", firm: "Harbor Seed", fit: 91, status: "replied", step: "Replied · asked for deck" },
  { i: "OA", name: "Omar Aziz", role: "Managing Partner", firm: "Dune Family Office", fit: 89, status: "sent", step: "First email · today" },
  { i: "SP", name: "Sara Patel", role: "Investor", firm: "Copperline Capital", fit: 88, status: "opened", step: "Follow-up 1 · Tue" },
  { i: "JB", name: "Jonas Berg", role: "Partner", firm: "Kestrel Partners", fit: 86, status: "sent", step: "First email · today" },
];

const STATUS: Record<string, string> = { replied: "Replied", opened: "Following up", sent: "Sent" };

const NAV = [["Home", 0], ["Campaigns", 0], ["Inbox", 3], ["Hot leads", 0], ["Deal Room", 0]] as const;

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

        <div className={s.window} data-reveal>
          <div className={s.bar}>
            <span className={s.dots} aria-hidden="true"><i /><i /><i /></span>
            <span className={s.crumbs}>Campaigns <b>/</b> <strong>Seed round · US fintech angels</strong></span>
            <span className={s.sample}>Sample data</span>
          </div>
          <div className={s.body}>
            <aside className={s.side} aria-hidden="true">
              <span className={s.newBtn}>+ New campaign</span>
              {NAV.map(([label, n]) => (
                <span key={label} className={label === "Campaigns" ? s.navOn : s.nav}>{label}{n ? <em>{n}</em> : null}</span>
              ))}
              <div className={s.meter}><small>Emails left</small><b>1,640</b><span><i style={{ width: "62%" }} /></span></div>
            </aside>

            <div className={s.main}>
              <div className={s.head}>
                <div>
                  <p className={s.title}>Seed round · US fintech angels</p>
                  <p className={s.meta}><span className={s.live} />Autopilot on · 40 emails a day · next batch 9:00 AM</p>
                </div>
                <div className={s.kpis}>
                  <span><b>412</b>found</span>
                  <span><b>286</b>emailed</span>
                  <span><b>9.4%</b>replied</span>
                  <span className={s.kpiHot}><b>11</b>interested</span>
                </div>
              </div>

              <div className={s.table} role="table" aria-label="Sample campaign">
                <div className={s.tr} role="row">
                  <span role="columnheader">Person</span><span role="columnheader">Fit</span><span role="columnheader">Status</span><span role="columnheader">Last step</span>
                </div>
                {ROWS.map((r) => (
                  <div key={r.name} className={s.tr} role="row">
                    <span role="cell" className={s.person}><i>{r.i}</i><span><b>{r.name}</b><small>{r.role}, {r.firm}</small></span></span>
                    <span role="cell"><em className={s.fit}>{r.fit}</em></span>
                    <span role="cell"><em className={s.status} data-s={r.status}>{STATUS[r.status]}</em></span>
                    <span role="cell" className={s.step}>{r.step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className={s.reply} aria-hidden="true">
              <p className={s.replyHead}><i>MR</i><span><b>Maya Rios</b><small>Fieldline Ventures · 2m</small></span><em>Interested</em></p>
              <p className={s.replyText}>Hi Sam, the take-rate numbers are interesting. Can you send the deck? Thursday afternoon works for a call.</p>
              <p className={s.replyDraft}><span>Your answer is drafted</span><b>Send with booking link →</b></p>
            </div>
          </div>
        </div>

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
