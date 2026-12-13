"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { Section, sheet } from "./Sheet";
import e from "./engine.module.css";

export type EngineState = "ready" | "on" | "paused" | "loading";

const REACH = [
  { value: "80M+", label: "decision-makers", note: "searched for every brief" },
  { value: "105M+", label: "companies", note: "with sector, size and market" },
  { value: "97%", label: "inbox rate", note: "from warmed-up mailboxes" },
];

const STEPS: { icon: IconName; title: string; text: string; see: string; href: string }[] = [
  { icon: "search", title: "Find", text: "Matches your brief on role, firm and market, minus your do-not-contact list.", see: "The plan you approve", href: "/app/new" },
  { icon: "research", title: "Research", text: "Reads each person’s firm, role and recent moves before a word is written.", see: "A note on every lead", href: "/app/campaigns" },
  { icon: "pen", title: "Write", text: "One short email per person, in plain words, signed by you.", see: "Every draft, up front", href: "/app/campaigns" },
  { icon: "followup", title: "Send & follow up", text: "A few at a time inside your daily cap, then two polite follow-ups.", see: "Sent, opened, replied", href: "/app/analytics" },
  { icon: "inbox", title: "Sort replies", text: "Sorted by intent, calls first, with your answer already drafted.", see: "Inbox, Hot leads, Slack", href: "/app/inbox" },
];

const STEP_STATE: Record<EngineState, string> = { on: "Running", paused: "Paused", ready: "", loading: "" };

/**
 * The whole machine on one card: how much it searches, what it does in order, and where you
 * see each step. The same card on Home and Campaigns, so the product explains itself once.
 */
export function Engine({ state = "ready", title = "How your autopilot works" }: { state?: EngineState; title?: string }) {
  const word = STEP_STATE[state];
  return (
    <Section title={title} more={<WatchButton className={`${sheet.sectionLink} ${e.watch}`}><Icon name="play" size="xs" />Watch it work · {WALKTHROUGH.length}</WatchButton>}>
      <div className={e.engine} data-state={state}>
        <dl className={e.reach}>
          {REACH.map((r) => (
            <div key={r.label}>
              <dt>{r.label}</dt>
              <dd>{r.value}</dd>
              <span>{r.note}</span>
            </div>
          ))}
        </dl>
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
                {word && <span className={e.state}><i />{word}</span>}
              </Link>
            </li>
          ))}
        </ol>
        <div className={e.foot}>
          <span><Icon name="shield" size="sm" />You approve once. It stops on its own when your emails run out, and a reply or opt-out ends that person’s follow-ups.</span>
          <Link href="/app/integrations">Get replies in Slack<Icon name="arrow-right" size="xs" /></Link>
        </div>
      </div>
    </Section>
  );
}
