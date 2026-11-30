import { Plus } from "lucide-react";
import { faqs } from "@/lib/site";
import styles from "./marketing.module.css";

export function Faq() {
  return (
    <div className={styles.faq}>
      <div>
        <span className="label-mono">Questions</span>
        <h2 className="h-section" style={{ marginTop: 14 }}>Asked <span className="serif">often.</span></h2>
        <p className="muted" style={{ marginTop: 14 }}>Something else? <a href="mailto:hello@freshlien.com" style={{ color: "var(--fg)", textDecoration: "underline", textUnderlineOffset: 3 }}>hello@freshlien.com</a></p>
      </div>
      <div className={styles.faqList}>
        {faqs.map((f) => (
          <details key={f.q} className={styles.faqItem}>
            <summary>{f.q}<Plus size={17} className={styles.faqIcon} /></summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
