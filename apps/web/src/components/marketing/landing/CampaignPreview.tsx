"use client";

import { useEffect, useState } from "react";
import { Check, Pause, Play, CornerUpLeft } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import s from "./hero.module.css";

const steps = ["Brief", "Matches", "Email", "Reply"];
const people = [
  ["JS", "Jo Stone", "Owner", "Pine Search"],
  ["LM", "Leo Miller", "Director", "West Talent"],
  ["NA", "Noor Ali", "Founder", "Hill Partners"],
];

export function CampaignPreview() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPlaying(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setStep((step + 1) % steps.length), 5200);
    return () => window.clearTimeout(timer);
  }, [step, playing]);

  return (
    <section className={s.preview} aria-label="Sample campaign for an AI app">
      <div className={s.panel}>
        <div className={s.top}>
          <LogoMark size={30} /><strong>Autopilot</strong><span>Example</span>
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause example" : "Play example"}>
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
        <div className={s.scene} key={step} aria-live={playing ? "off" : "polite"}>
          {step === 0 && <>
            <strong>Your brief</strong>
            <p className={s.prompt}>I built an AI app that turns interview notes into candidate summaries. Find recruiting agencies in the US.</p>
            <small>FreshLien looks for agency owners</small>
          </>}
          {step === 1 && <>
            <strong>People who fit your brief</strong>
            {people.map(([initials, name, title, firm]) => <div key={name} className={s.person}>
              <b>{initials}</b><div>{name}<span>{title} · {firm}</span></div><Check size={16} />
            </div>)}
          </>}
          {step === 2 && <>
            <strong>Email to Jo at Pine Search</strong>
            <p>Hi Jo, how does your team turn interview notes into a shortlist? I built an app that drafts a candidate summary for each recruiter to review.</p>
            <p>Could I send you a sample?</p>
            <small>You approve before sending</small>
          </>}
          {step === 3 && <>
            <strong>Jo replied</strong>
            <p className={s.prompt}>Yes, please. Could you show me how it handles notes from two interviewers?</p>
            <small><CornerUpLeft size={15} /> Follow-ups stopped. Your turn to reply.</small>
          </>}
        </div>
        <div className={s.rail}>
          {steps.map((label, i) => <button key={label} type="button" aria-pressed={step === i}
            onClick={() => { setStep(i); setPlaying(false); }}>{label}</button>)}
        </div>
      </div>
    </section>
  );
}
