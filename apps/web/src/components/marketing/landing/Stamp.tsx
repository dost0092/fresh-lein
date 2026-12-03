import s from "./landing.module.css";

/**
 * FreshLien's mark of approval: a violet rubber stamp. Nothing sends until you approve, so the
 * stamp is the brand's signature, on the hero, the plans and the final call to action.
 */
export function Stamp({ top = "Approved", bottom = "by you", className = "" }: { top?: string; bottom?: string; className?: string }) {
  return (
    <span className={`${s.stamp} ${className}`} aria-hidden="true">
      <span className={s.stampInner}>
        <b>{top}</b>
        <i>{bottom}</i>
      </span>
    </span>
  );
}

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
