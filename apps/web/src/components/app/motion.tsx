"use client";

import { useEffect, useRef, useState } from "react";

// The two pieces of motion the app shares: figures that count up when they arrive, and a
// drafted reply that writes itself in. Both finish at once when reduced motion is on.

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden;

/** Counts to a figure such as 320, "1,020" or "3.1%". Anything else is shown as it is. */
export function CountUp({ value }: { value: React.ReactNode }) {
  const text = typeof value === "number" ? value.toLocaleString() : typeof value === "string" ? value : "";
  const match = text.match(/^([\d,]+(?:\.(\d+))?)(%?)$/);
  const target = match ? Number(match[1].replaceAll(",", "")) : null;
  const decimals = match?.[2]?.length ?? 0;
  const from = useRef(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (target === null) return;
    const start = from.current;
    from.current = target;
    if (still() || start === target) { setNow(target); return; }
    let raf = 0, t0 = 0;
    const tick = (t: number) => {
      t0 ||= t;
      const p = Math.min(1, (t - t0) / 900);
      setNow(p === 1 ? target : start + (target - start) * (1 - (1 - p) ** 3));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setNow(target); };
  }, [target]);
  if (target === null) return <>{value}</>;
  return <>
    <span aria-hidden="true">{now.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}{match![3]}</span>
    <span className="sr-only">{text}</span>
  </>;
}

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
