"use client";

import { Users, Mail, Reply } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { examples } from "@/lib/starters";
import { handOffBrief, markets, suggestBrief } from "@/lib/brief";
import { productDomain } from "@/lib/productDomain";
import { Icon } from "@/components/Icon";
import h from "./home.module.css";

const goals = { raise: "Raise money", customers: "Find customers", partners: "Find partners", re_buyers: "Sell property", re_partners: "Find property partners" };

export function AutopilotBrief({ owner, project, ready, canSearch }: { owner: string; project: string; ready: boolean; canSearch: boolean }) {
  const router = useRouter();
  const [pending, navigate] = useTransition();
  const input = useRef<HTMLTextAreaElement>(null);
  const [manual, setManual] = useState(false);
  const [website, setWebsite] = useState("");
  const [text, setText] = useState("");
  const brief = text.trim();
  const domain = productDomain(manual ? brief : website);
  const { book, market, stage } = suggestBrief(domain ? "" : brief);
  const valid = !!domain || (manual && brief.length >= 12);

  function submit() {
    if (pending || !valid || !ready) return;
    if (domain) {
      handOffBrief(domain, owner, "");
      navigate(() => router.push("/app/new?from=autopilot&book=customers&project=new"));
    } else {
      handOffBrief(brief, owner, project);
      navigate(() => router.push("/app/new?from=autopilot"));
    }
  }

  return (
    <form className={h.brief} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor="autopilot-request"><Icon name="launch" size="sm" />{manual ? "Who should we reach?" : "Start with your website"}</label>
      {!manual && <p className={h.scanHint}>Enter your site to see who to contact and what to say.</p>}
      {manual ? (
        <textarea ref={input} id="autopilot-request" maxLength={1200} rows={2} value={text}
          placeholder="I built a tool for interview notes. Find recruiting agencies in Dallas…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); submit(); } }} />
      ) : (
        <div className={h.domain}>
          <Icon name="link" size="sm" />
          <input id="autopilot-request" inputMode="url" spellCheck={false} autoCapitalize="none" placeholder="yourcompany.com"
            aria-invalid={!!website && !domain} aria-describedby="brief-status" value={website} onChange={(e) => setWebsite(e.target.value)} />
        </div>
      )}
      {manual && !text && <div className={h.examples} role="group" aria-label="Try an example brief">
        {examples.map(({icon, name, brief}) => <button type="button" key={name} onClick={() => {
          setText(brief);
          input.current?.focus();
        }}><Icon name={icon} size="sm" />{name}</button>)}
      </div>}
      <button type="button" className={h.switchMode} onClick={() => {
        setManual(!manual);
        requestAnimationFrame(() => document.getElementById("autopilot-request")?.focus());
      }}><Icon name={manual ? "link" : "pen"} size="xs" />{manual ? "Use a website instead" : "No website? Write a short brief"}</button>
      {!manual && <ol className={h.flow} aria-label="How Autopilot works">
        <li><Users size={16} />Choose buyers</li>
        <li><Mail size={16} />Approve emails</li>
        <li><Reply size={16} />Review replies</li>
      </ol>}
      <div className={h.briefFooter}>
        <div id="brief-status" aria-live="polite">
          {valid && !domain && <strong>{goals[book]} · {markets.find((m) => m.id === market)?.label}{book === "raise" ? " · " + stage : ""}</strong>}
          <small>{!manual && website && !domain ? "Enter a public website like example.com." : manual && brief && !valid ? "Add a few more words about who you want to reach." : domain ? "Review the suggested buyers for " + domain : "Nothing is sent during a scan."}</small>
        </div>
        <button className="btn btn-signal" disabled={pending || !valid || !ready} aria-busy={pending}>{pending ? domain ? "Opening scan…" : "Opening brief…" : !manual || domain ? "Scan website" : canSearch ? "Build my plan" : "Prepare brief"} <Icon name={pending ? "loader" : "arrow-right"} className={pending ? "spin" : undefined} size="sm" /></button>
      </div>
    </form>
  );
}
