"use client";

import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Notice } from "@/components/app/Sheet";
import { Doorway } from "@/components/doors/Doorway";
import { Envelope, GOAL_POST } from "@/components/post/Post";
import { GOAL_DOOR } from "@/lib/doorArt";
import { goalIds, goals, type OutreachGoal } from "@/lib/outreach";
import { PRICE_PER_EMAIL } from "@/lib/plans";
import { SETUP_PROMISE } from "@/lib/setup";
import s from "./compose.module.css";

const STEPS = ["Who", "What you offer", "The facts", "Read and send"];

/** One question at a time. A step you've answered is a way back to it. */
export function ComposeSteps({ at, onGo, disabled }: { at: 0 | 1 | 2 | 3; onGo?: (step: 0 | 1 | 2) => void; disabled?: boolean }) {
  return (
    <ol className={s.steps} aria-label="New campaign steps">
      {STEPS.map((label, i) => (
        <li key={label} aria-current={i === at ? "step" : undefined} data-done={i < at || undefined}>
          {i < at && onGo ? <button type="button" disabled={disabled} onClick={() => onGo(i as 0 | 1 | 2)}>{label}</button> : <span>{label}</span>}
        </li>
      ))}
    </ol>
  );
}

/** Six kinds of people, six doors. The one you pick opens. */
export function DoorPicker({ value, onPick }: { value: OutreachGoal | null; onPick: (goal: OutreachGoal) => void }) {
  return (
    <div className={s.doors} role="group" aria-label="Who should hear from you?">
      {goalIds.map(id => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onPick(id)}>
          <span className={s.step}><Doorway door={GOAL_DOOR[id]} open={value === id} className={s.door} /></span>
          <span><b>{goals[id].label}</b><small>{goals[id].hint}</small></span>
        </button>
      ))}
    </div>
  );
}

/** The last look before it goes: the addressed envelope, how fast, and one yellow button. */
export function SendPanel({ goal, to, where, from, company, pace, onPace, autopilot, onAutopilot, balance, signedIn = true, busy, disabled, error, note, onSend }: {
  goal: OutreachGoal; to?: string; where?: string; from?: string; company?: string;
  pace: number; onPace: (n: number) => void; autopilot: boolean; onAutopilot: (on: boolean) => void;
  balance: number; signedIn?: boolean; busy: boolean; disabled?: boolean; error: { text: string; upgrade?: boolean } | null; note?: React.ReactNode;
  /** Left out inside a form, where the button submits it. */
  onSend?: () => void;
}) {
  const days = Math.max(1, Math.ceil(balance / Math.max(1, pace)));
  const empty = signedIn && balance <= 0;
  return (
    <aside className={s.send} aria-label="Send your campaign">
      <Envelope look={GOAL_POST[goal] ?? GOAL_POST.customers} to={to} where={where} from={from} company={company} className={s.small} />
      <div className={s.control}>
        <label htmlFor="pace">Emails a day<b>{pace}</b></label>
        <input id="pace" className="range" type="range" min={10} max={100} step={5} disabled={busy} value={pace} onChange={(e) => onPace(Number(e.target.value))} />
        <small>{empty ? `Emails cost $${PRICE_PER_EMAIL.toFixed(2)} each.` : signedIn ? `You have ${balance.toLocaleString("en-US")} emails, enough for ${days} ${days === 1 ? "day" : "days"}. More cost $${PRICE_PER_EMAIL.toFixed(2)} each.` : "Sign in to keep track of your emails."}</small>
      </div>
      <label className={s.switch}>
        <span><b>Autopilot</b><small>{autopilot ? "Sends and follows up by itself. Pause any time." : "You see the people before the first email goes out."}</small></span>
        <input type="checkbox" role="switch" disabled={busy} checked={autopilot} onChange={(e) => onAutopilot(e.target.checked)} />
      </label>
      {note}
      {error && <Notice tone="warn" icon="alert">{error.text}{error.upgrade && <> <Link href="/app/billing#emails" className="link">See plans</Link></>}</Notice>}
      {empty && <Notice tone="warn" icon="billing" action={<Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>}>You’re out of emails.</Notice>}
      <div className={s.go}>
        <button type={onSend ? "button" : "submit"} className="btn btn-lg btn-ask" onClick={onSend} disabled={busy || disabled || empty} aria-busy={busy}>
          {busy ? <><Icon name="loader" size="sm" className="spin" />Sending…</> : "Approve and start"}
        </button>
        <p role="status">{busy ? "Handing it over." : `Our AI agents warm up first. Your campaign starts ${SETUP_PROMISE}.`}</p>
      </div>
    </aside>
  );
}
