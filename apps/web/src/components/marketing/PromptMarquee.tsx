"use client";

import { useRouter } from "next/navigation";
import { PREFILL_EVENT } from "./HeroAsk";
import s from "./marketing.module.css";

// The moving strip of example requests. Each one is a button: it drops the prompt into the
// hero box and scrolls back up. Pauses on hover and focus; static for reduced motion.
export function PromptMarquee({ prompts }: { prompts: string[] }) {
  const router = useRouter();

  function pick(text: string) {
    const box = document.getElementById("hero-ask");
    if (!box) { router.push(`/signup?prompt=${encodeURIComponent(text)}`); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    window.dispatchEvent(new CustomEvent(PREFILL_EVENT, { detail: text }));
  }

  return (
    <div className={s.marquee} role="region" aria-label="Example requests">
      <div className={s.marqueeTrack}>
        {[0, 1].map((copy) => (
          <div key={copy} className={`${s.marqueeSet} ${copy ? s.marqueeDup : ""}`} aria-hidden={copy ? true : undefined}>
            {prompts.map((p) => (
              <button key={p} type="button" className={s.marqueeItem} tabIndex={copy ? -1 : undefined} onClick={() => pick(p)}>{p}</button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
