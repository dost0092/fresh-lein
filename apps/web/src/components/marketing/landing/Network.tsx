import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

// Figures for the data and sending network FreshLien runs on, as its provider publishes them.
const STATS = [
  { value: "80M+", label: "decision-makers", body: "Founders, partners, owners and heads of department. Every email is checked before it’s used." },
  { value: "105M+", label: "companies", body: "Search by market, size, location, stage and last funding round." },
  { value: "400M+", label: "people covered", body: "The wider people graph every match is drawn from." },
  { value: "97%", label: "inbox rate", body: "Sending domains come pre-warmed from day one. No DNS, no warm-up." },
];

const REGIONS = ["North America", "Europe", "Middle East", "Asia Pacific", "Southeast Asia", "Latin America", "Africa", "Oceania"];

const FLOW = [
  { title: "Finds and checks", body: "The agent picks the people who fit your brief and checks every address." },
  { title: "Sends at your pace", body: "From warmed domains, inside the daily cap you set. Nothing goes before you approve." },
  { title: "Sorts the replies", body: "Interested, question or not now, with your answer already drafted." },
];

/** The data and sending network: real figures, one real photo, no icon cards. */
export function Network() {
  return (
    <section id="network" className={`${s.section} ${s.band}`}>
      <div className="container">
        <div className={s.network}>
          <figure className={s.networkPhoto} data-reveal>
            <img src="/photos/focus.webp" alt="A founder at her laptop, reading replies" width={1200} height={1400} loading="lazy" decoding="async" />
            <figcaption>
              <span className={s.networkDot} aria-hidden="true" />
              <span><b>3 new replies</b><small>Interested · Question · Not now</small></span>
            </figcaption>
          </figure>

          <div className={s.networkCopy}>
            <SectionHead
              eyebrow="The network"
              title={<>No lists to buy. <em>No inboxes to warm.</em></>}
              sub="FreshLien runs on a global people database and sending network, ready the day you sign up."
            />
            <dl className={s.stats} data-reveal-group>
              {STATS.map((x, i) => (
                <div key={x.label} style={{ "--i": i } as React.CSSProperties}>
                  <dt><b className="tnum">{x.value}</b>{x.label}</dt>
                  <dd>{x.body}</dd>
                </div>
              ))}
            </dl>
            <p className={s.regions}><span>Covers</span>{REGIONS.join(" · ")}</p>
          </div>
        </div>

        <ol className={s.flow} data-reveal>
          {FLOW.map((f, i) => (
            <li key={f.title}><span className={s.flowNum}>0{i + 1}</span><b>{f.title}</b><p>{f.body}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
