"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Reveals [data-reveal] elements (and the children of [data-reveal-group]) once, as they
// scroll into view. The hidden state only applies under html.fl-js, set before paint.
export function RevealObserver() {
  const pathname = usePathname();

  useEffect(() => {
    (window as unknown as { __flReveal?: boolean }).__flReveal = true;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in), [data-reveal-group]:not(.is-in)"));
    for (const el of els) {
      if (el.hasAttribute("data-reveal-group")) {
        Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(i)));
      }
    }
    if (!("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("is-in")); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }
    }, { threshold: 0.15 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  return null;
}
