"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import type { ExamplePrompt } from "@/lib/site";
import { PREFILL_EVENT } from "./HeroAsk";
import s from "./marketing.module.css";

const KIND_ICON: Record<ExamplePrompt["kind"], IconName> = {
  Investors: "raise", Buyers: "home", Customers: "target", Partners: "partners", Lenders: "company",
};

// The moving row of example requests, as cards. Each drops its prompt into the hero box
// and scrolls back up. Pauses on hover and focus; a still, scrollable row for reduced motion.
export function PromptMarquee({ prompts }: { prompts: ExamplePrompt[] }) {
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
              <button key={p.text} type="button" className={s.promptCard} tabIndex={copy ? -1 : undefined} onClick={() => pick(p.text)}>
                <span className={s.promptKind}><Icon name={KIND_ICON[p.kind]} size="xs" />{p.kind}</span>
                <span className={s.promptText}>{p.text}</span>
                <span className={s.promptTry}>Try it <Icon name="arrow-up-right" size="xs" /></span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
