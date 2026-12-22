"use client";

import { useState } from "react";
import { goals, type OutreachGoal } from "@/lib/outreach";
import { Icon } from "./Icon";
import s from "./example.module.css";

// Fictional walkthrough only. These records never enter the account or the planner.
const samples = {
  customers: {
    name: "Jo Stone", role: "Owner", firm: "Pine Search", audience: "Recruiting agencies",
    why: "Jo runs a recruiting agency where several interviewers contribute to each shortlist.",
    subject: "Interview notes at Pine Search",
    message: "Hi Jo, how do you combine notes from multiple interviewers? We built a tool that turns them into one candidate summary. Could I send you an example?",
    reply: "Yes, please. Can you show me what happens if two interviewers disagree?"
  },
  b2b: {
    name: "Maya Chen", role: "VP of Finance", firm: "Summit Freight", audience: "Logistics companies",
    why: "Maya oversees finance at a freight carrier that bills across multiple routes.",
    subject: "Freight invoices at Summit",
    message: "Hi Maya, do you still check invoices against rate sheets by hand? Our software flags mismatches before payment. Would a sample report be useful?",
    reply: "Could you send the report and show how you handle fuel surcharges?"
  },
  raise: {
    name: "Amir Patel", role: "Partner", firm: "Orchard Seed", audience: "Seed funds in health tech",
    why: "Amir backs early healthcare software teams, including tools for independent clinics.",
    subject: "Seed round for clinic scheduling",
    message: "Hi Amir, I saw your focus on independent clinics. We’re raising a seed round to bring our appointment reminder tool to more practices. May I send you the deck?",
    reply: "Please send the deck. I’d like to understand how clinics adopt the product."
  },
  partners: {
    name: "Elena Ruiz", role: "Founder", firm: "Elm Studio", audience: "Dental marketing agencies",
    why: "Elena serves dental practices that may also need a bookkeeping partner.",
    subject: "A referral partner for Elm Studio",
    message: "Hi Elena, we handle bookkeeping for dental practices. When our clients need a new website, could we introduce them to your team?",
    reply: "That sounds useful. Could we talk through how introductions would work?"
  },
  re_buyers: {
    name: "Sara Khan", role: "Investment Director", firm: "Grove Holdings", audience: "Property investors",
    why: "Sara manages residential acquisitions in the Gulf for a family office.",
    subject: "New homes in Dubai Hills",
    message: "Hi Sara, we’re releasing a collection of apartments in Dubai Hills. Would it help to see the floor plans, prices and handover dates together?",
    reply: "Please share the details for the two-bedroom units and the payment schedule."
  },
  re_partners: {
    name: "Neel Rao", role: "Managing Director", firm: "Cedar Realty", audience: "International brokerages",
    why: "Neel leads a Mumbai brokerage with a team dedicated to Dubai property.",
    subject: "Dubai Marina listings for Cedar",
    message: "Hi Neel, we’re opening a new phase of homes in Dubai Marina. Are you taking on listings for your overseas buyers? I can send the agent pack.",
    reply: "Yes, send over the inventory and terms for partner agencies."
  }
};

export function CampaignExample({ goal }: { goal: OutreachGoal }) {
  const [view, setView] = useState("Email");
  const sample = samples[goal];
  const initials = sample.name.split(" ").map(part => part[0]).join("");
  return (
    <section className={s.card} aria-label="Fictional campaign example">
      <header><Icon name={goals[goal].icon} /><strong>{goals[goal].label}</strong><span>Example only</span></header>
      <div className={s.contact}>
        <b aria-hidden="true">{initials}</b>
        <div><strong>{sample.name}</strong><small>{sample.role} · {sample.firm}</small></div>
      </div>
      <div className={s.views} role="group" aria-label="Example campaign stages">
        {(["Match", "Email", "Reply"] as const).map((label) => (
          <button key={label} type="button" aria-pressed={view === label} onClick={() => setView(label)}>
            <Icon name={label === "Match" ? "target" : label === "Email" ? "mail" : "reply"} size="sm" />{label}
          </button>
        ))}
      </div>
      <div className={s.body} aria-live="polite">
        <strong>{view === "Match" ? sample.audience : (view === "Reply" ? "Re: " : "") + sample.subject}</strong>
        <p>{view === "Match" ? sample.why : view === "Reply" ? sample.reply : sample.message}</p>
      </div>
      <footer><Icon name={view === "Reply" ? "pause" : "shield"} size="sm" />
        {view === "Reply" ? "A reply stops follow-ups." : "You approve before sending."}
      </footer>
    </section>
  );
}
