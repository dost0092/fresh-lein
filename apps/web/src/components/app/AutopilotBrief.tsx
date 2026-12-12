"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { handOffBrief, markets, suggestBrief } from "@/lib/brief";
import { Icon } from "@/components/Icon";
import h from "./home.module.css";

const goals = { raise: "Raise money", customers: "Find customers", partners: "Find partners", re_buyers: "Sell property", re_partners: "Find property partners" };

export function AutopilotBrief({ owner, project, ready }: { owner: string; project: string; ready: boolean }) {
  const router = useRouter();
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
      <label htmlFor="autopilot-request">What do you want Autopilot to do?</label>
      <textarea id="autopilot-request" maxLength={1200} rows={2} value={text}
        placeholder="We help clinics reduce missed appointments. Find seed investors in the UK."
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } }} />
      <div className={h.briefFooter}>
        <div aria-live="polite">
          {valid && <strong>{goals[book]} · {markets.find((m) => m.id === market)?.label}{book === "raise" ? " · " + stage : ""}</strong>}
          <small>{brief && !valid ? "Add a few more words about who you want to reach." : "Review the audience and messages before anything sends."}</small>
        </div>
        <button className="btn btn-signal" disabled={!valid || !ready}>Build my plan <Icon name="arrow-right" size="sm" /></button>
      </div>
    </form>
  );
}
