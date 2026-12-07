"use client";

import { useId, useState } from "react";
import { Icon } from "@/components/Icon";
import { faqs } from "@/lib/site";
import styles from "./marketing.module.css";

// Accordion: real buttons (Enter/Space), aria-expanded, and a smooth height change via
// grid-template-rows. Closed answers are visibility:hidden, so they leave the tab order.
export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  const uid = useId();

  return (
    <div className={styles.faq}>
      <div className={styles.faqIntro} data-reveal>
        <p className={styles.faqEyebrow}>FAQ</p>
        <h2 className="h-section">Questions, <span className="serif">answered.</span></h2>
        <p className={styles.faqMore}>Something else? Write to <a href="mailto:hello@freshlien.com" className="link">hello@freshlien.com</a> or <a href="/book" className="link">book a call</a>.</p>
      </div>
      <div className={styles.faqList}>
        {faqs.map((f, i) => {
          const on = open === i;
          return (
            <div key={f.q} className={styles.faqItem}>
              <h3 className={styles.faqH}>
                <button
                  type="button"
                  id={`${uid}-q${i}`}
                  className={styles.faqQ}
                  aria-expanded={on}
                  aria-controls={`${uid}-a${i}`}
                  onClick={() => setOpen(on ? null : i)}
                >
                  {f.q}<Icon name="plus" size="sm" className={styles.faqIcon} />
                </button>
              </h3>
              <div id={`${uid}-a${i}`} role="region" aria-labelledby={`${uid}-q${i}`} className={`${styles.faqA} ${on ? styles.faqAOpen : ""}`}>
                <div><p>{f.a}</p></div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
