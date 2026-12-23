"use client";

import { useEffect, useRef, useState } from "react";

// A drafted reply writes itself in. It finishes at once when reduced motion is on.

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden;

/** Reveals a text once each time `run` changes. `typing` is false as soon as all of it is showing. */
export function useTyped(text: string, run: number) {
  const [shown, setShown] = useState<number | null>(null);
  const length = text.length;
  useEffect(() => {
    if (!run || !length || still()) return;
    let raf = 0, t0 = 0;
    const ms = Math.min(1600, length * 9);
    setShown(0);
    const tick = (t: number) => {
      t0 ||= t;
      const n = Math.floor(length * (t - t0) / ms);
      if (n >= length) { setShown(null); return; }
      setShown(n);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setShown(null); };
    // Only a new draft types itself; edits to it must not.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run]);
  return { typing: shown !== null, text: shown === null ? text : text.slice(0, shown) };
}
