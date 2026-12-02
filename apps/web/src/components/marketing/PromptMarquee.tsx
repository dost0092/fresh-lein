import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import type { ExamplePrompt } from "@/lib/site";
import s from "./marketing.module.css";

const KIND_ICON: Record<ExamplePrompt["kind"], IconName> = {
  Investors: "raise", Buyers: "home", Customers: "target", Partners: "partners", Lenders: "company",
};

// The moving row of example requests, as cards. Each opens the agent with that sentence
// typed in. Pauses on hover and focus; a still, scrollable row for reduced motion.
export function PromptMarquee({ prompts }: { prompts: ExamplePrompt[] }) {
  return (
    <div className={s.marquee} role="region" aria-label="Example requests">
      <div className={s.marqueeTrack}>
        {[0, 1].map((copy) => (
          <div key={copy} className={`${s.marqueeSet} ${copy ? s.marqueeDup : ""}`} aria-hidden={copy ? true : undefined}>
            {prompts.map((p) => (
              <Link key={p.text} href={`/app/agent?prompt=${encodeURIComponent(p.text)}`} className={s.promptCard} tabIndex={copy ? -1 : undefined}>
                <span className={s.promptKind}><Icon name={KIND_ICON[p.kind]} size="xs" />{p.kind}</span>
                <span className={s.promptText}>{p.text}</span>
                <span className={s.promptTry}>Ask the agent <Icon name="arrow-up-right" size="xs" /></span>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
