"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { handOffBrief, markets, suggestBrief } from "@/lib/brief";
import { Icon } from "@/components/Icon";
import h from "./home.module.css";

const goals = { raise: "Raise money", customers: "Find customers", partners: "Find partners", re_buyers: "Sell property", re_partners: "Find property partners" };

export function AutopilotBrief({ owner, project, ready }: { owner: string; project: string; ready: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLTextAreaElement>(null);
  const examples = [
    ["Raise funding", "Find seed investors in the UK who back healthcare startups."],
    ["Find customers", "Find operations directors at logistics companies in the United States."],
    ["Sell property", "Find buyers for off-plan apartments in Dubai."],
    ["Find partners", "Find distribution partners in Germany for our software."],
  ];
  const [text, setText] = useState("");
  const brief = text.trim();
  const { book, market, stage } = suggestBrief(brief);
  const valid = brief.length >= 12;

  function submit() {
    if (!valid || !ready) return;
    handOffBrief(brief, owner, project);
    router.push("/app/new?from=autopilot");
  }

  return (
    <form className={h.brief} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor="autopilot-request"><span className={h.orbit} aria-hidden="true" />Who do you want to reach?</label>
      <textarea ref={input} id="autopilot-request" maxLength={1200} rows={2} value={text}
        placeholder="We help clinics reduce missed appointments. Find seed investors in the UK."
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } }} />
      {!text && <div className={h.examples} role="group" aria-label="Try an example brief">
        <span>Try an example</span>
        {examples.map(([label, example]) => <button type="button" key={label} onClick={() => {
          setText(example);
          input.current?.focus();
        }}>{label}</button>)}
      </div>}
      <div className={h.briefFooter}>
        <div aria-live="polite">
          {valid && <strong>{goals[book]} · {markets.find((m) => m.id === market)?.label}{book === "raise" ? " · " + stage : ""}</strong>}
          <small>{brief && !valid ? "Add a few more words about who you want to reach." : "You approve before sending."}</small>
        </div>
        <button className="btn btn-signal" disabled={!valid || !ready}>Build my plan <Icon name="arrow-right" size="sm" /></button>
      </div>
    </form>
  );
}
