"use client";

import { useEffect, useRef, useState } from "react";
import s from "./minis.module.css";

/** True once the element has scrolled into view (never flips back). */
export function useInView<T extends Element>(threshold = 0.35) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    if (typeof IntersectionObserver === "undefined") { setInView(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [inView, threshold]);
  return [ref, inView] as const;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/**
 * The soft backdrop a mini product UI floats on, at the bottom of a feature card. The mini
 * bleeds off the card's bottom-right edge, like a window into the real product.
 * Decorative minis are aria-hidden and inert; interactive ones pass `interactive`.
 */
export function Stage({ children, interactive = false, bleed = true, className = "", label }: {
  children: React.ReactNode; interactive?: boolean; bleed?: boolean; className?: string; label?: string;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`${s.stage} ${bleed ? s.bleed : ""} ${className}`}
      data-in={inView || undefined}
      aria-hidden={interactive ? undefined : true}
      inert={interactive ? undefined : true}
      role={interactive ? "group" : undefined}
      aria-label={interactive ? label : undefined}
    >
      {children}
    </div>
  );
}
