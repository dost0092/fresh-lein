"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { partners } from "@/lib/proof";
import { solutions } from "@/lib/site";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

type Case = { tab: string; title: string; body: string; rows: { label: string; value: string }[]; href: string; icon: IconName; brief?: string; steps?: string[]; image?: string; photo?: string; photoAlt?: string };

const ICON: Record<string, IconName> = { fundraising: "raise", "real-estate": "home", sales: "target", agencies: "partners" };
// Unsplash photos (see public/photos/CREDITS.md).
const PHOTO: Record<string, string> = {
  fundraising: "A founder presenting to a small group around a whiteboard",
  "real-estate": "A modern two-storey house with a pool",
  sales: "A man on a call at his desk",
  agencies: "A small team gathered around a laptop",
};

// How the first email opens, per use case: concrete, so the reader can picture it.
const OPENER: Record<string, string> = {
  fundraising: "\u201CSaw you led Harbor's seed after their first 20 customers. We're at 31, growing 18% a month.\u201D",
  "real-estate": "\u201CYou closed two flips in Seminole Heights this spring. I have a 3-bed there at 30% under ARV.\u201D",
  sales: "\u201CYour team posted three compliance roles this month. Most banks your size hire us instead of the fourth.\u201D",
  agencies: "\u201CEach client gets its own brief, inbox and report. You review one screen on Monday.\u201D",
};
const GETS: Record<string, string> = {
  fundraising: "Replies with your deck and a booking link already in the draft",
  "real-estate": "Buyers sorted by who asked for numbers, who wants a viewing, who passed",
  sales: "Meetings with the people who own the budget, not a gatekeeper",
  agencies: "A client-ready PDF report every week, no spreadsheet",
};

// Partners once there are real ones; until then, the four things FreshLien is built for.
const CASES: Case[] = partners.length
  ? partners.map((p) => ({ tab: p.name, title: `${p.name} partnership`, body: p.body, rows: p.stats.slice(0, 4), href: p.href ?? "/book", icon: "partners", image: p.image }))
  : solutions.map((x) => ({
      tab: x.name,
      title: `${x.headline} ${x.headlineSerif}`,
      body: x.sub,
      rows: [
        { label: "Who it finds", value: x.audience.slice(0, 3).join(", ") },
        { label: "How it opens", value: OPENER[x.slug] ?? "A line about them, then one about you" },
        { label: "What you get", value: GETS[x.slug] ?? "Replies sorted, answers drafted" },
        { label: "To start", value: "A 30-minute call, then 100 emails free" },
      ],
      href: `/solutions/${x.slug}`,
      icon: ICON[x.slug] ?? "target",
      brief: x.examplePrompt,
      steps: x.steps.map((st) => st.title),
      photo: PHOTO[x.slug] ? `/photos/${x.slug}.webp` : undefined,
      photoAlt: PHOTO[x.slug],
    }));

export function Showcase() {
  const [i, setI] = useState(0);
  const c = CASES[i];

  function onKey(e: React.KeyboardEvent, n: number) {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = (n + d + CASES.length) % CASES.length;
    setI(next);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  }

  return (
    <section id="use-cases" className={s.section}>
      <div className="container">
        <SectionHead
          eyebrow={partners.length ? "Partners" : "Use cases"}
          title={partners.length ? "Built with our partners." : <>Pick what you&rsquo;re closing. <em>It knows who to ask.</em></>}
          sub={partners.length ? undefined : "The same agent, briefed for your kind of deal. Here is who it finds and how the first email opens."}
        />

        <div className={s.cases} data-reveal>
          <div className={s.caseTabs} role="tablist" aria-label="Use cases" aria-orientation="horizontal">
            {CASES.map((x, n) => (
              <button key={x.tab} type="button" role="tab" id={`case-tab-${n}`} aria-controls="case-panel" aria-selected={n === i} tabIndex={n === i ? 0 : -1} data-on={n === i}
                onClick={() => setI(n)} onKeyDown={(e) => onKey(e, n)}>
                <Icon name={x.icon} size="sm" />{x.tab}
              </button>
            ))}
          </div>

          <div className={s.casePanel} id="case-panel" role="tabpanel" aria-labelledby={`case-tab-${i}`} key={i}>
            <div className={s.caseCopy}>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
              <dl className={s.facts}>
                {c.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
              </dl>
              <Link href={c.href} className={s.textLink}>Read the {c.tab.toLowerCase()} playbook <Icon name="arrow-right" size="xs" /></Link>
            </div>

            {c.image ? (
              <div className={s.caseImage} style={{ backgroundImage: `url(${c.image})` }} />
            ) : c.photo ? (
              <figure className={s.casePhoto}>
                <img src={c.photo} alt={c.photoAlt ?? ""} width={1400} height={1050} loading="lazy" decoding="async" />
                <figcaption className={s.brief}>
                  <span className={s.briefHead}><Icon name="agent" size="sm" />Example brief</span>
                  <span className={s.briefText}>{c.brief}</span>
                </figcaption>
              </figure>
            ) : (
              <div className={s.brief}>
                <div className={s.briefHead}><Icon name="agent" size="sm" />Example brief</div>
                <p className={s.briefText}>{c.brief}</p>
                {c.steps && (
                  <ol className={s.briefSteps}>
                    {c.steps.map((st, n) => <li key={st}><span>{n + 1}</span>{st}</li>)}
                  </ol>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
