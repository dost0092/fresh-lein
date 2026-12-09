"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./marketing.module.css";

// 100 squares = 100 free emails. On scroll-in they fill, then two light up: the two
// replies a free account reads in full. Illustrative, not a promised reply rate.
const LIT = [17, 66]; // in the order they light up; the label points at the last
const ORDER = new Map(LIT.map((n, k) => [n, k]));

export function FreeCells() {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStep(100); setPicked(true); return; }
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !timer) {
        io.disconnect();
        timer = setInterval(() => setStep((s) => {
          if (s >= 100) { clearInterval(timer); setPicked(true); return 100; }
          return s + 4;
        }), 24);
      }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); if (timer) clearInterval(timer); };
  }, []);

  return (
    <div ref={ref}>
      <div className={styles.cells} role="img" aria-label="100 emails sent free, first 2 replies read free" data-picked={picked || undefined}>
        {Array.from({ length: 100 }, (_, i) => {
          const k = ORDER.get(i);
          const lit = k !== undefined && picked;
          return (
            <span
              key={i}
              className={`${styles.cell} ${i < step ? styles.cellFound : ""} ${lit ? styles.cellLit : ""}`}
              style={k !== undefined ? { transitionDelay: picked ? `${k * 140}ms` : "0ms" } : undefined}
            >
              {k === LIT.length - 1 && <span className={styles.cellTip} aria-hidden="true">2 replies · free</span>}
            </span>
          );
        })}
      </div>
      <div className={styles.cellsLegend}>
        <span><i style={{ background: "var(--signal)" }} /> Reply, read free</span>
        <span><i style={{ background: "color-mix(in srgb, var(--fg) 10%, var(--bg-3))", border: "1px solid var(--line)" }} /> Emailed free</span>
      </div>
    </div>
  );
}
