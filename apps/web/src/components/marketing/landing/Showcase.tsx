"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { partners } from "@/lib/proof";
import { featuredSolutions as solutions, type Solution } from "@/lib/site";
import { SampleEmail } from "../SampleEmail";
import { Laptop, PanelsTopLeft, Camera, PhoneCall } from "lucide-react";
import { SectionHead } from "./SectionHead";
import s from "./landing.module.css";

const caseIcons = [Laptop, PanelsTopLeft, Camera, PhoneCall];

type Case = {
  tab: string;
  slug: string;
  short: string;
  href: string;
  brief: string;
  email?: Solution["email"];
  stats?: { label: string; value: string }[];
};

const cases: Case[] = partners.length
  ? partners.map((p) => ({ tab: p.name, slug: "agencies", short: p.body, brief: p.body, href: p.href ?? "/book", stats: p.stats }))
  : solutions.map((x) => ({
      tab: x.name, slug: x.slug, short: x.short, href: `/solutions/${x.slug}`,
      brief: x.examplePrompt, email: x.email,
    }));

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
          center
          eyebrow={partners.length ? "Partners" : "Use cases"}
          title={partners.length ? "Built with our partners" : "Who do you want to reach?"}
          sub={partners.length ? undefined : "Pick an example to see how one sentence becomes a personal email."}
        />
        <div className={s.caseTabs} role="tablist" aria-label={partners.length ? "Partners" : "Use cases"}>
          {cases.map((x, n) => {
            const CaseIcon = caseIcons[n] ?? Laptop;
            return (
            <button key={x.tab} type="button" role="tab" id={`case-tab-${n}`} aria-label={x.tab}
              aria-controls="case-panel" aria-selected={n === i} tabIndex={n === i ? 0 : -1}
              onClick={() => setI(n)} onKeyDown={(e) => onKey(e, n)}>
              <CaseIcon size={28} strokeWidth={1.6} aria-hidden />
              <strong>{x.tab}</strong>
              <span>{x.short}</span>
              <Icon name={n === i ? "success" : "chevron-down"} />
            </button>
            );
          })}
        </div>
        <div className={s.casePanel} id="case-panel" role="tabpanel" aria-labelledby={`case-tab-${i}`}>
          <div className={s.caseBrief}>
            <span>{current.email ? "Sample brief" : current.tab}</span>
            <p>{current.brief}</p>
            <Link href={current.href}>
              {current.email ? `Explore ${current.tab.toLowerCase()}` : "Learn more"} <Icon name="arrow-right" />
            </Link>
          </div>
          {current.email && <SampleEmail email={current.email} />}
          {current.stats && <dl>{current.stats.map(({ label, value }) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}</dl>}
        </div>
      </div>
    </section>
  );
}
