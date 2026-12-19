"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { Section, sheet } from "./Sheet";
import e from "./engine.module.css";

export type EngineState = "ready" | "on" | "paused" | "loading";

const STEPS: { icon: IconName; title: string; text: string; see: string; href: string }[] = [
  { icon: "search", title: "Find", text: "Find people by role, company and market.", see: "The plan you approve", href: "/app/new" },
  { icon: "research", title: "Research", text: "Check each person’s role and company.", see: "Check matches", href: "/app/campaigns" },
  { icon: "pen", title: "Write", text: "Draft a personal email for each match.", see: "Review emails", href: "/app/campaigns" },
  { icon: "followup", title: "Send & follow up", text: "Send at your daily pace, with two follow-ups.", see: "Sent, opened, replied", href: "/app/analytics" },
  { icon: "inbox", title: "Sort replies", text: "Review interested replies first.", see: "Open inbox", href: "/app/inbox" },
];

const STEP_STATE: Record<EngineState, string> = { on: "Running", paused: "Paused", ready: "", loading: "" };

/** Explain each campaign step and link to its workspace view. */
export function Engine({ state = "ready", title = "How Autopilot works" }: { state?: EngineState; title?: string }) {
  const word = STEP_STATE[state];
  return (
    <Section title={title} more={<WatchButton className={`${sheet.sectionLink} ${e.watch}`}><Icon name="play" size="xs" />Watch it work · {WALKTHROUGH.length}</WatchButton>}>
      <div className={e.engine} data-state={state}>
        <ol className={e.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Link href={s.href} className={e.step}>
                <span className={e.stepTop}>
                  <span className={e.mark}><Icon name={s.icon} size="sm" /></span>
                  <span className={e.n}>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <b>{s.title}</b>
                <p>{s.text}</p>
                <span className={e.see}><Icon name="eye" size="xs" />{s.see}</span>

              </Link>
            </li>
          ))}
        </ol>
        <div className={e.foot}>
          <span>{word && <span className={e.state}><i />{word}</span>}Follow-ups stop on reply or opt-out. Sending pauses at zero credits.</span>
          <Link href="/app/integrations">Get replies in Slack<Icon name="arrow-right" size="xs" /></Link>
        </div>
      </div>
    </Section>
  );
}
