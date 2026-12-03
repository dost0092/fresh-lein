import { customers, showSlots } from "@/lib/proof";
import s from "./landing.module.css";

/** Customer logos, scrolling. Hidden on the live site until real logos are added. */
export function LogoStrip() {
  if (!customers.length && !showSlots) return null;
  const row = customers.length ? customers : Array.from({ length: 8 }, (_, i) => ({ name: `Logo ${i + 1}`, src: "", href: undefined }));
  return (
    <section className={s.logos} aria-label="Customers">
      <div className="container">
        <p className={s.logosLabel}>{customers.length ? "Trusted by teams raising, selling and closing" : "Customer logos · add them in lib/proof.ts"}</p>
        <div className={s.marquee}>
          <div className={s.marqueeTrack}>
            {[...row, ...row].map((l, i) => (
              <span key={i} className={l.src ? s.logo : `${s.logo} ${s.slot}`} aria-hidden={i >= row.length}>
                {l.src ? <img src={l.src} alt={l.name} height={24} /> : l.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
