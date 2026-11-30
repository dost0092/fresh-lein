"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./marketing.module.css";

// 100 squares = 100 people found. The best 5 light up when scrolled into view.
const LIT = new Set([3, 17, 42, 66, 88]);

export function FreeCells() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !timer) {
        timer = setInterval(() => setStep((s) => (s >= 105 ? s : s + 3)), 30);
      }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); if (timer) clearInterval(timer); };
  }, []);

  return (
    <div ref={ref}>
      <div className={styles.cells} role="img" aria-label="100 people found, 5 emailed for free">
        {Array.from({ length: 100 }, (_, i) => (
          <span key={i} className={`${styles.cell} ${i < step ? (LIT.has(i) && step > 100 ? styles.cellLit : styles.cellFound) : ""}`} />
        ))}
      </div>
      <div className={styles.cellsLegend}>
        <span><i style={{ background: "var(--signal)" }} /> Emailed free</span>
        <span><i style={{ background: "color-mix(in srgb, var(--fg) 10%, var(--bg-3))", border: "1px solid var(--line)" }} /> Found, ready to unlock</span>
      </div>
    </div>
  );
}
