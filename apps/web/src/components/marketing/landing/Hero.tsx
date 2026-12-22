"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Mail, Reply, Search, ShieldCheck } from "lucide-react";
import { FREE_EMAILS } from "@/lib/plans";
import { WebsiteStart } from "./WebsiteStart";
import s from "./hero.module.css";

const example = [
  { label: "Match", icon: Search, title: "Jo Stone · Pine Search", text: "Jo runs a recruiting agency. Her team could use your interview tool to turn notes into candidate shortlists." },
  { label: "Email", icon: Mail, title: "Your draft for Jo", text: "Hi Jo, how do you turn interview notes into a shortlist? I built a tool that drafts a summary for each candidate. Can I send a sample?" },
  { label: "Reply", icon: Reply, title: "Jo replied · Pine Search", text: "Could you send a sample shortlist? We often have two people interviewing the same candidate." },
];

function CampaignStory() {
  const [step, setStep] = useState(2);
  return (
    <section className={s.story} aria-label="Example campaign for an interview tool">
      {/* The repository already contains optimized WebP photographs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/photos/agencies.webp" alt="Colleagues reviewing work together at a laptop" width={1400} height={1050} fetchPriority="high" />
      <div className={s.thread}>
        <div className={s.threadHead}>
          <span>Example</span>
          <div role="group" aria-label="Example campaign steps">
            {example.map(({ label, icon: Icon }, index) => (
              <button type="button" key={label} aria-pressed={step === index} onClick={() => setStep(index)}>
                <Icon size={14} aria-hidden />{label}
              </button>
            ))}
          </div>
        </div>
        <div className={s.message} aria-live="polite" aria-atomic="true">
          {example.map(({ title, text }, index) => (
            <div key={title} aria-hidden={index !== step}>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Hero() {
  return (
    <section className={s.hero}>
      <div className={`container ${s.splitHero}`}>
        <div className={s.copy}>
          <a className={s.kicker} href="#autopilot">Autopilot for founders <ArrowUpRight size={15} /></a>
          <h1>You built a product. <span>Let’s find your customers.</span></h1>
          <p className={s.intro}>Paste in your website and we’ll look for people who could use what you’ve built. We write to each one, you give the OK, and we nudge anyone who goes quiet.</p>
          <WebsiteStart />
        </div>
        <CampaignStory />
      </div>
      <div className={`container ${s.assurances}`}>
        <span><Check size={17} />Your first {FREE_EMAILS} emails are on us</span>
        <span><ShieldCheck size={17} />Nothing goes out until you say yes</span>
        <span><Reply size={17} />Once they reply, we stop chasing</span>
      </div>
    </section>
  );
}
