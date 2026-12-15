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

export function FounderClients() {
  if (!founderClients.length) return null;
  return (
    <section className={s.references} aria-labelledby="founder-clients">
      <div className="container">
        <h2 id="founder-clients">Clients our founder has worked with</h2>
        <ul>
          {founderClients.slice(0, 5).map(({ name, href }) => (
            <li key={name}>{href ? <a href={href}>{name}</a> : name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
