"use client";

import { useEffect, useState } from "react";

/** The word under the hero underline, changing every few seconds. Static with reduced motion. */
export function RotatingWord({ words, className }: { words: string[]; className?: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % words.length), 2600);
    return () => clearInterval(t);
  }, [words.length]);
  return <span key={i} className={className} style={{ display: "inline-block", animation: "fade-up .45s var(--ease-out) both" }}>{words[i]}</span>;
}
