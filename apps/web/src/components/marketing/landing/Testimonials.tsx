"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { showSlots, testimonials } from "@/lib/proof";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

/** Real customers only. Hidden on the live site until lib/proof.ts has testimonials. */
export function Testimonials() {
  const [i, setI] = useState(0);
  if (!testimonials.length && !showSlots) return null;

  if (!testimonials.length) {
    return (
      <section className={s.section}>
        <div className="container">
          <SectionHead n="05" label="Customers" title={<>In their <em>words</em></>} />
          <div className={`${s.slotBox} ${s.slot}`}>
            Testimonials go here: square photo, name, role, quote and one number. Add real ones in lib/proof.ts; this section stays hidden on the live site until then.
          </div>
        </div>
      </section>
    );
  }

  const t = testimonials[i];
  const step = (d: 1 | -1) => setI((i + d + testimonials.length) % testimonials.length);
  return (
    <section className={s.section}>
      <div className="container">
        <SectionHead n="05" label="Customers" title={<>In their <em>words</em></>}>
          <div className={s.sliderNav}>
            <button type="button" className={s.squareArrow} aria-label="Previous" onClick={() => step(-1)}><Icon name="arrow-left" size="sm" /></button>
            <button type="button" className={s.squareArrow} aria-label="Next" onClick={() => step(1)}><Icon name="arrow-right" size="sm" /></button>
          </div>
        </SectionHead>
        <div className={s.faces}>
          {testimonials.map((x, n) => (
            <button key={x.name} type="button" data-on={n === i} onClick={() => setI(n)} aria-label={x.name}>
              <img src={x.photo} alt="" />
            </button>
          ))}
        </div>
        <figure className={s.quote}>
          <blockquote>“{t.quote}”</blockquote>
          <figcaption><strong>{t.name}</strong><span>{t.role}</span></figcaption>
          {t.stat && <div className={s.quoteStat}><span>{t.stat.label}</span><b>{t.stat.value}</b></div>}
        </figure>
      </div>
    </section>
  );
}
