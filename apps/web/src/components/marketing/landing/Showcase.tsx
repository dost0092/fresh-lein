"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { partners } from "@/lib/proof";
import { solutions } from "@/lib/site";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

type File = { tab: string; title: string; body: string; rows: { label: string; value: string }[]; href: string; icon: IconName; brief?: string; steps?: string[]; image?: string };

const ICON: Record<string, IconName> = { fundraising: "raise", "real-estate": "home", sales: "target", agencies: "partners" };

// Partners once there are real ones; until then, the four things FreshLien is built for.
const FILES: File[] = partners.length
  ? partners.map((p) => ({ tab: p.name, title: `${p.name} partnership`, body: p.body, rows: p.stats.slice(0, 4), href: p.href ?? "/book", icon: "partners", image: p.image }))
  : solutions.map((x) => ({
      tab: x.name,
      title: `${x.headline} ${x.headlineSerif}`,
      body: x.sub,
      rows: [
        { label: "Who it finds", value: x.audience.slice(0, 3).join(", ") },
        { label: "Where", value: "Any market, any country" },
        { label: "First campaign", value: "Free: 100 found, 5 emailed" },
      ],
      href: `/solutions/${x.slug}`,
      icon: ICON[x.slug] ?? "target",
      brief: x.examplePrompt,
      steps: x.steps.map((st) => st.title),
    }));

export function Showcase() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % FILES.length), 8000);
    return () => window.clearInterval(id);
  }, [paused]);

  const f = FILES[i];
  return (
    <section className={s.section} onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="container">
        <SectionHead n="02" label={partners.length ? "Partners" : "Who it's for"} title={partners.length ? <>Built with <em>our partners</em></> : <>One agent, <em>four kinds of deals</em></>} />
        <div className={s.folder}>
          <div className={s.folderTabs} role="tablist" aria-label="Use cases">
            {FILES.map((x, n) => (
              <button key={x.tab} type="button" role="tab" aria-selected={n === i} data-on={n === i} onClick={() => setI(n)}>
                <Icon name={x.icon} size="sm" />{x.tab}
              </button>
            ))}
          </div>
          <div className={s.folderBody} key={i}>
            <div className={s.folderCopy}>
              <h3>{f.title}</h3>
              <p className={s.grey}>{f.body}</p>
              <dl className={s.ledger}>
                {f.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}
              </dl>
              <Link href={f.href} className={s.inkLink}>Read the {f.tab.toLowerCase()} playbook <Icon name="arrow-right" size="xs" /></Link>
            </div>
            {f.image ? (
              <div className={s.folderImage} style={{ backgroundImage: `url(${f.image})` }} />
            ) : (
              <div className={s.brief}>
                <span className="label-mono">The brief</span>
                <p className={s.briefText}>{f.brief}<span className={s.caret} aria-hidden="true" /></p>
                {f.steps && (
                  <ol className={s.briefSteps}>
                    {f.steps.map((st, n) => <li key={st}><span>{n + 1}</span>{st}</li>)}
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
