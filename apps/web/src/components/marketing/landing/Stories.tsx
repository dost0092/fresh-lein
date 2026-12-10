import Link from "next/link";
import { ArrowIcon } from "@/components/ArrowIcon";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// Three campaigns as the planner sets them up, one per market we serve. These are examples of
// what a customer gets on day one — the people searched, the first email, the plan — not
// customer stories. Real ones go in lib/proof.ts and show in the Testimonials section.

const STORIES = [
  {
    market: "Dubai · Real estate",
    img: "/photos/real-estate.webp",
    who: "An off-plan developer in Dubai Hills",
    reach: "Channel-partner brokerages in London, Mumbai and Riyadh",
    subject: "partners for dubai hills",
    body: "Hi Sara, your team sells a lot of Dubai stock to UK buyers. We're launching 140 units in Dubai Hills in March, 5% commission, handover Q4 2027. Want the partner pack?",
    stats: [["320", "brokerages matched"], ["30 / day", "on autopilot"]], cadence: "3 emails over 12 days",
  },
  {
    market: "United States · Fundraising",
    img: "/photos/fundraising.webp",
    who: "A seed-stage fintech in Austin",
    reach: "Angels and seed funds that have backed payments companies",
    subject: "seed round, payments",
    body: "Hi Mark, you backed two payments companies last year, so this might be relevant. We help US clinics get paid 30 days faster, and we're raising a $1.5M seed. Would you like the deck?",
    stats: [["410", "investors matched"], ["25 / day", "on autopilot"]], cadence: "3 emails over 14 days",
  },
  {
    market: "Europe · B2B sales",
    img: "/photos/sales.webp",
    who: "A logistics software team in Berlin",
    reach: "Heads of operations at mid-size freight forwarders",
    subject: "customs paperwork",
    body: "Hi Lena, forwarders your size usually lose a day per shipment on customs paperwork. We cut that to minutes for teams across Germany and the Netherlands. Worth a 20-minute look?",
    stats: [["900", "buyers matched"], ["40 / day", "on autopilot"]], cadence: "3 emails over 10 days",
  },
];

export function Stories() {
  return (
    <section id="stories" className={`${s.section} ${s.band}`}>
      <div className="container">
        <SectionHead
          eyebrow="What it looks like"
          title={<>You say who. <em>It does the rest.</em></>}
          sub="Three campaigns as the planner sets them up on day one, in the Gulf, the US and Europe. Names are illustrative."
        />
        <div className={s.stories} data-reveal-group>
          {STORIES.map((x, i) => (
            <article key={x.market} className={s.card} style={{ "--i": i } as React.CSSProperties}>
              <header className={s.cardHead}>
                <img src={x.img} alt="" width={88} height={88} loading="lazy" decoding="async" />
                <span><b>{x.who}</b><small>{x.market}</small></span>
                <em>Example</em>
              </header>
              <p className={s.cardReach}>Wants to reach {x.reach.charAt(0).toLowerCase() + x.reach.slice(1)}.</p>
              <blockquote className={s.cardMail}>
                <small>Subject: {x.subject}</small>
                {x.body}
              </blockquote>
              <div className={s.cardStats}>
                {x.stats.map(([v, l]) => <div key={l}><b className="tnum">{v}</b><span>{l}</span></div>)}
              </div>
              <p className={s.cardFoot}>{x.cadence}, stops when they reply</p>
            </article>
          ))}
        </div>
        <div className={s.storiesCta} data-reveal>
          <Link href="/signup" className="btn btn-signal">Plan mine with 100 free emails <ArrowIcon size={11} /></Link>
        </div>
      </div>
    </section>
  );
}
