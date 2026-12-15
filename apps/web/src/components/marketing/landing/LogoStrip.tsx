import { customers, founderClients } from "@/lib/proof";
import s from "./landing.module.css";

/** Customer logos. Hidden until lib/proof.ts lists real ones. */
export function LogoStrip() {
  if (!customers.length) return null;
  return (
    <section className={s.logos} aria-label="Customers">
      <div className="container">
        <p className={s.logosLabel}>Used by teams raising, selling and closing</p>
        <ul className={s.logoRow}>
          {customers.map((l) => (
            <li key={l.name}>{l.href ? <a href={l.href}><img src={l.src} alt={l.name} height={24} /></a> : <img src={l.src} alt={l.name} height={24} />}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const skylines = {
  europe: <>
    <path fill="#bfd6ff" d="M9 71V43l14-16 14 16v28zM62 71V36l14-11 14 11v35z" />
    <path fill="#fff6de" d="M31 71V30l6-3v-5h5v-5h8v5h5v5l6 3v41z" />
    <path fill="#466dd0" d="M40 71V59a6 6 0 0 1 12 0v12M14 71V58h9v13M71 71V56h9v15" />
    <path d="M17 46v5m8-5v5m14-16v6m7-6v6m7-6v6m17 0v6m9-6v6M31 46h30M62 37h28" />
    <path fill="#fdcd45" d="M5 44l18-21 8 9v7l-8-9-12 14z" />
  </>,
  usa: <>
    <path fill="#c6dcff" d="M10 71V43h24v28M57 71V31h22v40z" />
    <path fill="#fff6de" d="M30 71V32h5V20h6v-6h7v6h6v12h5v39z" />
    <path fill="#456bcc" d="M67 71V45l23-7v33zM40 71V58h10v13" />
    <path d="M44.5 14V5M36 39v13m8-23v23m8-13v13M17 50v5m8-5v5m-8 6v5m8-5v5" />
    <path stroke="#fff" d="M73 50h11m-11 6h11m-11 6h11" />
  </>,
  dubai: <>
    <path fill="#c6dcff" d="M10 71V52h5V33l12-7v26h5v19M67 71V49l17-10v32z" />
    <path fill="#fff6de" d="M29 71V55h5V44h5V31h4V21h4V12h4v17h4v12h4v15h5v15z" />
    <path d="M49 12V3m-2 28v40m-7-17v17m15-19v19M21 39v23m53-9v12m5-15v15" />
    <path fill="#456bcc" d="M62 71q13-15 4-42 22 18 24 42z" />
    <path stroke="white" d="M74 48q6 8 8 17m-11-4h8" />
  </>,
};

export function FounderClients() {
  return (
    <section className={s.references} aria-labelledby="founder-clients">
      <div className="container">
        <span className={s.trackRecord}>Our founder’s experience</span>
        <h2 id="founder-clients">Clients we’ve helped</h2>
        <ul>
          {founderClients.map(({ region, count, label, art }) => (
            <li key={region}>
              <div>
                <h3>{region}</h3>
                <p><b>{count}</b> {label}</p>
              </div>
              <svg aria-hidden="true" viewBox="0 0 100 84" width="104" height="88" fill="none" stroke="#112448" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="74" cy="20" r="12" fill="#ffcf43" stroke="none" />
                {skylines[art]}
                <path d="M4 71h92m-78 6h19m4 0h33" />
              </svg>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
