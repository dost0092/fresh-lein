"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { GoalPicker } from "@/components/GoalPicker";
import { CampaignExample } from "@/components/CampaignExample";
import { goals, playbookFor, type OutreachGoal } from "@/lib/outreach";
import { handOffBrief, markets, suggestBrief } from "@/lib/brief";
import { productDomain } from "@/lib/productDomain";
import { Icon } from "@/components/Icon";
import h from "./home.module.css";

export function AutopilotBrief({ owner, project, ready, canSearch, preview }: { preview: boolean; owner: string; project: string; ready: boolean; canSearch: boolean }) {
  const router = useRouter();
  const [pending, navigate] = useTransition();
  const input = useRef<HTMLTextAreaElement>(null);
  const [selected, setSelected] = useState<OutreachGoal>();
  const [manual, setManual] = useState(false);
  const [website, setWebsite] = useState("");
  const [text, setText] = useState("");
  const brief = text.trim();
  const domain = productDomain(manual ? brief : website);
  const { book, market, stage } = suggestBrief(domain || !manual ? "" : brief, "customers", selected && playbookFor(selected));
  const goal = selected ?? book;
  const scan = goal === "customers" && !!domain;
  const valid = !!domain || (manual && brief.length >= 12);

  function submit() {
    if (pending || !valid || !ready) return;
    if (domain) {
      handOffBrief(domain, owner, "");
      navigate(() => router.push("/app/new?from=autopilot&project=new&book=" + goal));
    } else {
      handOffBrief(brief, owner, project);
      navigate(() => router.push("/app/new?from=autopilot&book=" + goal));
    }
  }

  return (<>
    <form className={h.brief} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <h2>Who do you want to reach?</h2>
      <GoalPicker compact value={goal} onChange={setSelected} />
      <div className={h.composer}>
        <label className="sr-only" htmlFor="autopilot-request">{manual ? "Your brief" : "Your website"}</label>
        {manual ? (
          <textarea ref={input} id="autopilot-request" maxLength={1200} rows={3} value={text} aria-describedby="brief-status"
            placeholder={goals[goal].example}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } }} />
        ) : (
          <input id="autopilot-request" inputMode="url" spellCheck={false} autoCapitalize="none" autoComplete="url" placeholder="yourcompany.com"
            aria-invalid={!!website && !domain} aria-describedby="brief-status" value={website} onChange={(e) => setWebsite(e.target.value)} />
        )}
        <div className={h.bar}>
          <div className={h.modes} role="group" aria-label="Start from">
            {([[false, "link", "Website"], [true, "pen", "Write a brief"]] as const).map(([mode, icon, label]) => (
              <button key={label} type="button" aria-pressed={manual === mode} onClick={() => {
                setManual(mode);
                requestAnimationFrame(() => document.getElementById("autopilot-request")?.focus());
              }}><Icon name={icon} size="xs" />{label}</button>
            ))}
          </div>
          {manual && !text && <button type="button" className={h.example} onClick={() => {
            setSelected(goal);
            setText(goals[goal].example);
            input.current?.focus();
          }}>Use the example</button>}
          <button className="btn btn-signal" disabled={!valid || !ready || pending}>{pending ? "Opening…" : scan || (goal === "customers" && !manual) ? "Scan website" : canSearch ? "Build my plan" : "Review my brief"} <Icon name="arrow-right" size="sm" /></button>
        </div>
      </div>
      <p id="brief-status" aria-live="polite" className={h.status}>
        {!manual && website && !domain ? "Enter a public website like example.com."
          : manual && brief && !valid ? "Add a few more words about who you want to reach."
          : scan ? "Next: suggested buyers for " + domain
          : valid && !domain ? `${goals[goal].label} in ${markets.find((m) => m.id === market)?.label}${book === "raise" ? " · " + stage : ""}`
          : goals[goal].hint + " Nothing sends without your approval."}
      </p>
    </form>
    {preview && <CampaignExample goal={goal} />}
  </>);
}
