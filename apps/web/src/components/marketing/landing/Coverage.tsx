"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { FREE_EMAILS, FREE_REPLIES, PRICE_PER_EMAIL } from "@/lib/plans";
import { CampaignExample } from "@/components/CampaignExample";
import { GoalPicker } from "@/components/GoalPicker";
import type { OutreachGoal } from "@/lib/outreach";
import s from "./hero.module.css";

export function Coverage({ goal, onChange }: { goal: OutreachGoal; onChange?: (goal: OutreachGoal) => void }) {
  const [localGoal, setLocalGoal] = useState(goal);
  const selected = onChange ? goal : localGoal;
  return (
    <section className={s.promise} aria-labelledby="promise-heading">
      <div className={`container ${s.layout}`}>
        <div>
          <div className={s.label}>Campaign preview</div>
          <h2 id="promise-heading">See who you could reach.</h2>
          <p>Explore a fictional campaign, from the first match to the reply. On a 30-minute call, we’ll build yours together.</p>
          <GoalPicker value={selected} onChange={onChange ?? setLocalGoal} />
          <ul>
            <li><Check />Choose a group to approach first.</li>
            <li><Check />Write an email that speaks to their problem.</li>
            <li><Check />Set a daily limit. Nothing sends until you approve.</li>
          </ul>
          <details>
            <summary>What’s included for free?</summary>
            <p>Your first campaign includes {FREE_EMAILS} emails across introductions and follow-ups. Read your first {FREE_REPLIES} replies in full. Sending stops when credits run out. Additional emails cost ${PRICE_PER_EMAIL.toFixed(2)} each. <Link href="/pricing">View pricing</Link></p>
          </details>
        </div>
        <div className={s.preview}><CampaignExample goal={selected} /></div>
      </div>
    </section>
  );
}
