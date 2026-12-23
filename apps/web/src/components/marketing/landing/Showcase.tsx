"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { partners } from "@/lib/proof";
import { featuredSolutions, type Solution } from "@/lib/site";
import { STAGES, stageLabel, type Kind } from "@/lib/stages";
import { SampleEmail } from "../SampleEmail";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

type Case = {
  tab: string;
  slug: string;
  short: string;
  href: string;
  brief: string;
  email?: Solution["email"];
  stats?: { label: string; value: string }[];
  kind?: Kind;
  photo: string;
};

// The three jobs FreshLien does, then B2B sales. Each runs on its own pipeline.
const JOBS: { at: number; tab: string; kind: Kind; photo: string }[] = [
  { at: 0, tab: "Win customers", kind: "sales", photo: "customers" },
  { at: 2, tab: "Raise from investors", kind: "raise", photo: "fundraising" },
  { at: 3, tab: "Sell property", kind: "property", photo: "real-estate" },
  { at: 1, tab: "Sell to companies", kind: "sales", photo: "sales" },
];

const cases: Case[] = partners.length
  ? partners.map((p) => ({ tab: p.name, slug: "agencies", short: p.body, brief: p.body, href: p.href ?? "/book", stats: p.stats, photo: "customers" }))
  : JOBS.map(({ at, tab, kind, photo }) => {
      const x = featuredSolutions[at];
      return { tab, kind, photo, slug: x.slug, short: x.short, href: `/solutions/${x.slug}`, brief: x.examplePrompt, email: x.email };
    });

export function Showcase() {
  const [i, setI] = useState(0);
  const current = cases[i];

  function onKey(e: React.KeyboardEvent<HTMLButtonElement>, n: number) {
    const next = {
      ArrowRight: n + 1, ArrowDown: n + 1, ArrowLeft: n - 1, ArrowUp: n - 1,
      Home: 0, End: cases.length - 1,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const index = (next + cases.length) % cases.length;
    setI(index);
    document.getElementById(`case-tab-${index}`)?.focus();
  }

  return (
    <section id="use-cases" className={`${s.section} ${s.useCases}`}>
      <div className="container">
        <SectionHead
          title={partners.length ? "Built with our partners" : "One place for sales, fundraising and property"}
          sub={partners.length ? undefined : "Choose a job to see the brief, the first email and the pipeline it runs on."}
        />
        <div className={s.caseTabs} role="tablist" aria-label={partners.length ? "Partners" : "Use cases"}>
          {cases.map((x, n) => (
            <button key={x.tab} type="button" role="tab" id={`case-tab-${n}`} aria-label={x.tab}
              aria-controls="case-panel" aria-selected={n === i} tabIndex={n === i ? 0 : -1}
              onClick={() => setI(n)} onKeyDown={(e) => onKey(e, n)}>
              {x.tab}
            </button>
          ))}
        </div>
        <div className={s.casePanel} id="case-panel" role="tabpanel" aria-labelledby={`case-tab-${i}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={i} className={s.casePhoto} src={`/photos/case-${current.photo}.webp`} alt="" width={1600} height={1067} loading="lazy" />
          <div className={s.caseBrief}>
            <span>{current.email ? "Sample brief" : current.tab}</span>
            <p>{current.brief}</p>
            <Link href={current.href}>
              {current.email ? "See how it works" : "Learn more"} <Icon name="arrow-right" />
            </Link>
          </div>
          {current.email && <SampleEmail email={current.email} />}
          {current.stats && <dl>{current.stats.map(({ label, value }) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>}
          {current.kind && (
            <ol className={s.caseStages} aria-label="Pipeline stages">
              {STAGES.filter((x) => x !== "passed").map((x) => <li key={x}>{stageLabel(x, current.kind!)}</li>)}
            </ol>
          )}
        </div>
      </div>
    </section>
  );
}
