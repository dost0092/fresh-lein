"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Rocket } from "lucide-react";
import { useProfile } from "@/components/app/useProfile";
import { useWorkspace } from "@/lib/workspace";
import s from "@/components/app/pages.module.css";

const goals = [
  { id: "investors", label: "Investors", hint: "Angels, VCs, family offices" },
  { id: "buyers", label: "Buyers", hint: "Cash buyers, funds, acquirers" },
  { id: "customers", label: "Customers", hint: "Decision makers who buy" },
  { id: "partners", label: "Partners", hint: "Agencies, resellers, allies" },
  { id: "hiring", label: "Talent", hint: "People you want on the team" },
];

export default function Welcome() {
  const router = useRouter();
  const ws = useWorkspace();
  const { profile, save } = useProfile();
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState("investors");
  const [who, setWho] = useState("");
  const [company, setCompany] = useState("");
  const [offer, setOffer] = useState("");

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const prompt = q.get("prompt");
    if (prompt) setWho(prompt);
  }, []);
  useEffect(() => { setCompany(profile.company); setOffer(profile.offer); }, [profile.company, profile.offer]);

  const first = profile.name.split(" ")[0];
  const goalLabel = goals.find((g) => g.id === goal)?.label.toLowerCase();

  function launch() {
    save({ ...profile, company, offer });
    ws.setOnboarded();
    const prompt = `Goal: reach ${goalLabel}. ${who.trim()}${offer.trim() ? `\nWhat we offer: ${offer.trim()}` : ""}`;
    router.push(`/app?prompt=${encodeURIComponent(prompt)}&auto=1`);
  }

  return (
    <div className={`${s.welcome} dots`}>
      <div className={s.wCard}>
        <div className={s.steps}>{[0, 1, 2].map((i) => <div key={i} className={`${s.stepBar} ${i <= step ? s.stepOn : ""}`}><span /></div>)}</div>
        <span className="label-mono">Step {step + 1} of 3</span>

        {step === 0 && (
          <div className="fade-up" style={{ display: "grid", gap: 20 }} key="0">
            <h1 className={s.wTitle}>{first ? `${first}, w` : "W"}ho are you <em>trying to reach?</em></h1>
            <div className={s.goals}>
              {goals.map((g) => (
                <button key={g.id} className={`${s.goal} ${goal === g.id ? s.goalOn : ""}`} onClick={() => setGoal(g.id)}>
                  <b>{g.label}</b><span>{g.hint}</span>
                </button>
              ))}
            </div>
            <div className={s.field}>
              <label htmlFor="who">Describe them in a sentence</label>
              <textarea id="who" className="textarea" value={who} onChange={(e) => setWho(e.target.value)}
                placeholder="e.g. Seed funds in Europe that back B2B fintech, cheques of $250k–$1M" />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="fade-up" style={{ display: "grid", gap: 20 }} key="1">
            <h1 className={s.wTitle}>What should they <em>hear about?</em></h1>
            <div className={s.field}><label htmlFor="co">Company or project name</label><input id="co" className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Capital" /></div>
            <div className={s.field}><label htmlFor="offer">What you offer, in plain words</label><textarea id="offer" className="textarea" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="We're raising $1.5M for software that helps landlords price rent. 40 paying customers, growing 15% a month." /></div>
          </div>
        )}

        {step === 2 && (
          <div className="fade-up" style={{ display: "grid", gap: 20 }} key="2">
            <h1 className={s.wTitle}>Ready for <em>take-off.</em></h1>
            <div className={s.summary}>
              <div><span>Reaching</span><span style={{ textTransform: "capitalize" }}>{goalLabel}</span></div>
              <div><span>Who</span><span>{who || "—"}</span></div>
              <div><span>Offer</span><span>{offer || "—"}</span></div>
            </div>
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>The agent researches, finds up to 100 people and brings you a plan. On Free it emails the best 5 — only after you approve.</p>
          </div>
        )}

        <div className={s.wFoot}>
          {step > 0 ? <button className="btn btn-quiet" onClick={() => setStep(step - 1)}><ArrowLeft size={14} /> Back</button>
            : <button className="btn btn-quiet" onClick={() => { ws.setOnboarded(); router.push("/app"); }}>Skip</button>}
          {step < 2 ? (
            <button className="btn btn-primary" disabled={step === 0 && !who.trim()} onClick={() => setStep(step + 1)}>Continue <ArrowRight size={14} /></button>
          ) : (
            <button className="btn btn-signal btn-lg" onClick={launch}><Rocket size={15} /> Build my campaign</button>
          )}
        </div>
      </div>
    </div>
  );
}
