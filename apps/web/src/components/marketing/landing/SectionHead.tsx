import s from "./landing.module.css";

/** A ledger-style section header: a numbered index on a hairline, the title, and a short aside. */
export function SectionHead({ n, label, title, aside, children }: { n: string; label: string; title: React.ReactNode; aside?: string; children?: React.ReactNode }) {
  return (
    <div className={s.ledgerHead} data-reveal>
      <div className={s.ledgerRule}><span>{n}</span><span>{label}</span></div>
      <div className={s.ledgerRow}>
        <h2 className="h-section">{title}</h2>
        {aside && <p className={s.ledgerAside}>{aside}</p>}
        {children}
      </div>
    </div>
  );
}
