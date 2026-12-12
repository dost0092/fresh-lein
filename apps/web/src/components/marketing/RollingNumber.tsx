"use client";

import { useEffect, useRef, useState } from "react";
import s from "./marketing.module.css";

// A number that rolls when it changes: the old value slides out and the new one slides
// in (up when the value grows, down when it shrinks). Tabular digits, so nothing jiggles.
export function RollingNumber({ value, rank }: { value: string; rank: number }) {
  const [shown, setShown] = useState({ cur: value, prev: null as string | null, dir: 1, n: 0 });
  const last = useRef({ value, rank });

  useEffect(() => {
    if (value === last.current.value) return;
    const dir = rank >= last.current.rank ? 1 : -1;
    setShown((st) => ({ cur: value, prev: st.cur, dir, n: st.n + 1 }));
    last.current = { value, rank };
  }, [value, rank]);

  // If the animation never runs (background tab, reduced motion), never leave both values showing.
  useEffect(() => {
    if (shown.prev === null) return;
    const t = setTimeout(() => setShown((st) => ({ ...st, prev: null })), 400);
    return () => clearTimeout(t);
  }, [shown.n, shown.prev]);

  return (
    <span className={s.roll} data-dir={shown.dir > 0 ? "up" : "down"}>
      {shown.prev !== null && (
        <span key={`o${shown.n}`} className={s.rollOut} aria-hidden="true" onAnimationEnd={() => setShown((st) => ({ ...st, prev: null }))}>{shown.prev}</span>
      )}
      <span key={`i${shown.n}`} className={shown.n ? s.rollIn : undefined}>{shown.cur}</span>
    </span>
  );
}
