"use client";

import { useState } from "react";
import { ArrowUpRight, Check, CreditCard, Mail, ChevronRight, Inbox, Reply, Search, ShieldCheck } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

const example = [
  { label: "Match", icon: Search, title: "Why this buyer fits", text: "Jo runs a recruiting agency. Her team interviews candidates and turns the notes into shortlists for clients.", status: "Buyer profile" },
  { label: "Email", icon: Mail, title: "Subject · Interview notes", text: "Hi Jo, how do you turn interview notes into a shortlist? Northstar drafts a summary for each candidate. Can I send a sample?", status: "Draft for review" },
  { label: "Reply", icon: Reply, title: "Re: Interview notes", text: "Could you send a sample shortlist? We often have two people interviewing the same candidate.", status: "Interested" },
];

function CampaignStory() {
  const [step, setStep] = useState(2);
  const current = example[step];
  return (
    <section className={s.record} aria-label="Sample outreach for Northstar, an interview tool">
      <div className={s.recordBar}>
        <Inbox size={16} /> Northstar <ChevronRight size={14} /> Recruiting agencies
        <span>Example</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/agencies.webp" alt="Recruiting team reviewing a candidate together" width={1400} height={1050} fetchPriority="high" />
      <div className={s.contact}>
        <span aria-hidden="true">JS</span>
        <div><strong>Jo Stone</strong><small>Owner, Pine Search</small></div>
        <small data-reply={step === 2}>{current.status}</small>
      </div>
      <div className={s.switcher} role="group" aria-label="Follow Jo’s conversation">
        {example.map(({ label, icon: Icon }, index) => (
          <button key={label} type="button" aria-pressed={step === index} onClick={() => setStep(index)}>
            <Icon size={15} />{label}
          </button>
        ))}
      </div>
      <div className={s.message} aria-live="polite" aria-atomic="true">
        {example.map(({ title, text }, index) => (
          <div key={title} aria-hidden={index !== step}>
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={`container ${s.splitHero}`}>
        <div className={s.copy}>
          <a className={s.kicker} href="#autopilot">Explore Autopilot <ArrowUpRight size={15} /></a>
          <h1>Find new customers. <span>Start with your site.</span></h1>
          <p className={s.intro}>FreshLien finds companies that need your product and drafts a personal email for each buyer. Approve the campaign and Autopilot handles the follow-ups.</p>
          <WebsiteStart />
        </div>
        <CampaignStory />
      </div>
      <div className={`container ${s.assurances}`}>
        <span><Check size={17} />{FREE_EMAILS} emails free</span>
        <span><CreditCard size={17} />No card needed</span>
        <span><ShieldCheck size={17} />You approve before sending</span>
      </div>
    </section>
  );
}
