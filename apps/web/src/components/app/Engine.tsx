"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Doorway } from "@/components/doors/Doorway";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { Section, sheet } from "./Sheet";
import e from "./engine.module.css";

export type EngineState = "ready" | "on" | "paused" | "loading";

const STEPS: { title: string; text: string; see: string; href: string }[] = [
  { title: "Find", text: "The right role, at the right company.", see: "The plan you approve", href: "/app/new" },
  { title: "Research", text: "A second look at each person.", see: "Check matches", href: "/app/campaigns" },
  { title: "Write", text: "A personal email for each one.", see: "Review emails", href: "/app/campaigns" },
  { title: "Send & follow up", text: "At your pace, with two follow-ups.", see: "Sent, opened, replied", href: "/app/analytics" },
  { title: "Sort replies", text: "The yeses come first.", see: "Open inbox", href: "/app/inbox" },
];

const STEP_STATE: Record<EngineState, string> = { on: "Running", paused: "Paused", ready: "", loading: "" };

/** One door, opening a little more at each step. Each step links to its page. */
export function Engine({ state = "ready", title = "How Autopilot works" }: { state?: EngineState; title?: string }) {
  const word = STEP_STATE[state];
  return (
    <Section title={title} more={<WatchButton className={`${sheet.sectionLink} ${e.watch}`}><Icon name="play" size="xs" />Watch it work · {WALKTHROUGH.length}</WatchButton>}>
      <div className={e.engine} data-state={state}>
        <ol className={e.steps}>
          {STEPS.map((s, i) => (
            <li key={s.title} style={{ "--turn": `${i * -15.5}deg` } as React.CSSProperties}>
              <Link href={s.href} className={e.step}>
                <Doorway small door="signal" open={i > 0} className={e.door} />
                <span className={e.words}>
                  <b>{s.title}</b>
                  <span>{s.text}</span>
                  <em>{s.see}</em>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <div className={e.foot}>
          <span>{word && <span className={e.state}><i />{word}</span>}A reply or opt-out stops the follow-ups. Sending pauses at zero emails.</span>
          <Link href="/app/integrations">Get replies in Slack<Icon name="arrow-right" size="xs" /></Link>
        </div>
      </div>
    </Section>
  );
}
