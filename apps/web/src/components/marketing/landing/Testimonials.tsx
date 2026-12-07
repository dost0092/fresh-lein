import { testimonials } from "@/lib/proof";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

/** Real customers only. Hidden until lib/proof.ts has testimonials. */
export function Testimonials() {
  if (!testimonials.length) return null;
  return (
    <section className={s.section}>
      <div className="container">
        <SectionHead eyebrow="Customers" title="In their words." />
        <div className={s.grid3} data-reveal-group>
          {testimonials.map((t, i) => (
            <figure key={t.name} className={s.quote} style={{ "--i": i } as React.CSSProperties}>
              <blockquote>“{t.quote}”</blockquote>
              <figcaption>
                <img src={t.photo} alt="" width={36} height={36} />
                <span><strong>{t.name}</strong><small>{t.role}</small></span>
                {t.stat && <span className={s.quoteStat}><small>{t.stat.label}</small><b>{t.stat.value}</b></span>}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
