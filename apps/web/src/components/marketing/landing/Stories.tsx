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
    plan: ["320 brokerages matched", "3 emails over 12 days", "30 a day, on autopilot"],
  },
  {
    market: "United States · Fundraising",
    img: "/photos/fundraising.webp",
    who: "A seed-stage fintech in Austin",
    reach: "Angels and seed funds that have backed payments companies",
    subject: "seed round, payments",
    body: "Hi Mark, you backed two payments companies last year, so this might be relevant. We help US clinics get paid 30 days faster, and we're raising a $1.5M seed. Would you like the deck?",
    plan: ["410 investors matched", "3 emails over 14 days", "25 a day, on autopilot"],
  },
  {
    market: "Europe · B2B sales",
    img: "/photos/sales.webp",
    who: "A logistics software team in Berlin",
    reach: "Heads of operations at mid-size freight forwarders",
    subject: "customs paperwork",
    body: "Hi Lena, forwarders your size usually lose a day per shipment on customs paperwork. We cut that to minutes for teams across Germany and the Netherlands. Worth a 20-minute look?",
    plan: ["900 people matched", "3 emails over 10 days", "40 a day, on autopilot"],
  },
];

export function Stories() {
  return (
    <section id="stories" className={`${s.section} ${s.band}`}>
      <div className="container">
        <SectionHead
          eyebrow="What it looks like"
          title={<>One website in. <em>A campaign out.</em></>}
          sub="Three example campaigns, as the planner sets them up in the US, the Gulf and Europe. Names and companies are illustrative."
        />
        <div className={s.stories} data-reveal-group>
          {STORIES.map((x, i) => (
            <article key={x.market} className={s.story} style={{ "--i": i } as React.CSSProperties}>
              <div className={s.storyPhoto}>
                <img src={x.img} alt="" width={640} height={360} loading="lazy" decoding="async" />
                <span className={s.storyMarket}>{x.market}</span>
                <span className={s.storyTag}>Example</span>
              </div>
              <div className={s.storyBody}>
                <p className={s.storyWho}><b>{x.who}</b> wants to reach {x.reach.charAt(0).toLowerCase() + x.reach.slice(1)}.</p>
                <div className={s.storyMail}>
                  <span className={s.storyMailSub}><small>Subject</small>{x.subject}</span>
                  <p>{x.body}</p>
                </div>
                <ul className={s.storyPlan}>{x.plan.map((p) => <li key={p}>{p}</li>)}</ul>
              </div>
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
