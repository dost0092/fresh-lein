"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { partners } from "@/lib/proof";
import { solutions } from "@/lib/site";
import s from "./landing.module.css";

type Slide = { title: string; em: string; body: string; stats: { label: string; value: string }[]; href: string; icon: IconName; quote?: string; image?: string };

const ICON: Record<string, IconName> = { fundraising: "raise", "real-estate": "home", sales: "target", agencies: "partners" };

// Partners once there are real ones; until then, the four things FreshLien is built for.
const SLIDES: Slide[] = partners.length
  ? partners.map((p) => ({ title: p.name, em: "partnership", body: p.body, stats: p.stats.slice(0, 4), href: p.href ?? "/book", icon: "partners", image: p.image }))
  : solutions.map((x) => ({
      title: "Built for",
      em: x.name.toLowerCase(),
      body: x.sub,
      stats: [
        { label: "Who it finds", value: x.audience.slice(0, 2).join(", ") },
        { label: "Where", value: "Any market" },
        { label: "Starts with", value: x.steps[0].title },
        { label: "First campaign", value: "Free" },
      ],
      href: `/solutions/${x.slug}`,
      icon: ICON[x.slug] ?? "target",
      quote: x.examplePrompt,
    }));

export function Showcase() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % SLIDES.length), 7000);
    return () => window.clearInterval(id);
  }, [paused]);

  const x = SLIDES[i];
  return (
    <section className={s.section} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="container">
        <div className={s.show} key={i}>
          <div className={s.showCopy}>
            <h2 className="h-section">{x.title} <em>{x.em}</em></h2>
            <p className={s.grey}>{x.body}</p>
            <dl className={s.stats}>
              {x.stats.map((st) => (
                <div key={st.label}><dt>{st.label}</dt><dd>{st.value}</dd></div>
              ))}
            </dl>
            <Link href={x.href} className="btn btn-soft">Learn more</Link>
          </div>
          <div className={s.showArt} style={x.image ? { backgroundImage: `url(${x.image})` } : undefined}>
            {!x.image && (
              <>
                <span className={s.showIcon}><Icon name={x.icon} size="lg" /></span>
                {x.quote && (
                  <figure className={s.showQuote}>
                    <span className="label-mono">Ask the agent</span>
                    <blockquote>“{x.quote}”</blockquote>
                  </figure>
                )}
              </>
            )}
          </div>
        </div>
        <div className={s.dots} role="tablist" aria-label="Slides">
          {SLIDES.map((sl, n) => (
            <button key={n} type="button" role="tab" aria-selected={n === i} aria-label={`${sl.title} ${sl.em}`} data-on={n === i} onClick={() => setI(n)} />
          ))}
        </div>
      </div>
    </section>
  );
}
