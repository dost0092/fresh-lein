"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "@/components/Icon";
import s from "./agentRun.module.css";

// The hero preview: one agent session, played once. A prompt goes in, the agent works
// through its tools, writes a plan, then stops and waits for you. Nothing "sends" until
// the visitor clicks Approve, the same rule the product follows.
const PROMPT = "Find US angels who back proptech. We're raising a $1.5M pre-seed.";
const STEPS: { icon: IconName; tool: string; run: string; done: string }[] = [
  { icon: "research", tool: "web_search", run: "Researching the market", done: "Read 14 sources on proptech seed rounds" },
  { icon: "people", tool: "find_people", run: "Finding investors", done: "100 angels and seed funds match" },
  { icon: "shield", tool: "verify_emails", run: "Verifying emails", done: "100 of 100 deliverable" },
  { icon: "draft", tool: "write_drafts", run: "Writing first emails", done: "5 personal drafts · follow-ups day 3 and 7" },
];
const REPLY = "Plan's ready. Five go out free today, written to each investor's last proptech deal. Nothing sends until you approve.";
const WORDS = REPLY.split(" ");

// Phases: 0 typing · 1..4 tools · 5 reply · 6 waiting · 7 sending · 8 sent
const STEP_MS = 850;

export function AgentRun() {
  const [phase, setPhase] = useState(0);
  const [chars, setChars] = useState(0);
  const [words, setWords] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [run, setRun] = useState(0);
  const t0 = useRef(0);
  const reduced = useRef(false);

  const finish = useCallback(() => { setChars(PROMPT.length); setPhase(6); setWords(WORDS.length); }, []);

  useEffect(() => {
    reduced.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current) { finish(); setElapsed(6.4); return; }
    setPhase(0); setChars(0); setWords(0); setElapsed(0);
    t0.current = performance.now() + 500;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    // Type the prompt.
    const typeStart = 500, perChar = 18;
    for (let i = 1; i <= PROMPT.length; i++) at(typeStart + i * perChar, () => setChars(i));
    let t = typeStart + PROMPT.length * perChar + 350;
    // Tools, one after another.
    for (let i = 1; i <= STEPS.length; i++) { at(t, () => setPhase(i)); t += STEP_MS; }
    // Stream the reply.
    at(t, () => setPhase(5));
    for (let i = 1; i <= WORDS.length; i++) at(t + i * 45, () => setWords(i));
    t += WORDS.length * 45 + 250;
    at(t, () => setPhase(6));
    return () => timers.forEach(clearTimeout);
  }, [run, finish]);

  // The status-line clock runs while the agent works.
  useEffect(() => {
    if (reduced.current || phase >= 6) return;
    const id = window.setInterval(() => setElapsed(Math.max(0, (performance.now() - t0.current) / 1000)), 100);
    return () => clearInterval(id);
  }, [phase, run]);

  const approve = () => {
    if (phase !== 6) return;
    setPhase(7);
    window.setTimeout(() => setPhase(8), reduced.current ? 0 : 700);
  };

  const working = phase < 6;
  const current = phase === 0 ? "Reading your brief" : phase <= 4 ? STEPS[phase - 1].run : "Writing the plan";

  return (
    <section className={s.panel} aria-label="Preview: the FreshLien agent planning a campaign">
      <header className={s.top}>
        <span className={s.session}>
          <span className="icon-tile icon-tile-sm icon-tile-solid"><Icon name="agent" size="xs" /></span>
          <b>FreshLien agent</b>
          <span className={s.branch}>pre-seed-investors</span>
        </span>
        {phase >= 6 ? (
          <button type="button" className={s.replay} onClick={() => setRun((r) => r + 1)} aria-label="Replay the preview">
            <Icon name="retry" size="xs" />Replay
          </button>
        ) : (
          <span className={s.live}><span className="dot dot-live" />Running</span>
        )}
      </header>

      <div className={s.body}>
        {/* The brief */}
        <div className={s.prompt}>
          <span>{PROMPT.slice(0, chars)}</span>
          {chars < PROMPT.length && <i className={s.caret} aria-hidden="true" />}
        </div>

        {/* Work log */}
        <ol className={s.log} data-show={phase >= 1}>
          {STEPS.map((st, i) => {
            const n = i + 1;
            const state = phase > n ? "done" : phase === n ? "run" : "todo";
            return (
              <li key={st.tool} className={s.step} data-state={state}>
                <span className={s.stepIcon}>
                  {state === "done" ? <Icon name="check" size="xs" /> : state === "run" ? <Icon name="loader" size="xs" className="spin" /> : <Icon name={st.icon} size="xs" />}
                </span>
                <span className={s.stepText}>
                  <b>{state === "done" ? st.done : st.run}</b>
                  <code>{st.tool}</code>
                </span>
              </li>
            );
          })}
        </ol>

        {/* Reply */}
        <p className={s.reply} data-show={phase >= 5}>
          {WORDS.map((w, i) => <span key={i} data-on={i < words}>{w} </span>)}
        </p>

        {/* Approval */}
        <div className={s.approve} data-show={phase >= 6} data-state={phase >= 8 ? "sent" : phase === 7 ? "sending" : "wait"}>
          <div className={s.approveMeta}>
            <span className={s.approveLabel}>{phase >= 8 ? "Sent" : "Waiting for you"}</span>
            <span className={s.approveText}>{phase >= 8 ? "5 emails out · replies land in your inbox" : "Email 5 investors now · $0 on the free plan"}</span>
          </div>
          {phase >= 8 ? (
            <span className={s.sent}><Icon name="check" size="sm" />Done</span>
          ) : (
            <button type="button" className={`btn btn-signal btn-sm ${s.approveBtn}`} onClick={approve} disabled={phase !== 6} tabIndex={phase >= 6 ? 0 : -1}>
              {phase === 7 ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="approve" size="sm" />}
              Approve & send
            </button>
          )}
        </div>
      </div>

      {/* Status line */}
      <footer className={s.status} aria-hidden="true">
        {working ? (
          <span className={s.statusRun}><span className={s.pulse} /><span className={s.shimmer}>{current}…</span></span>
        ) : (
          <span className={s.statusIdle}>{phase >= 8 ? "Campaign live" : "Paused for approval"}</span>
        )}
        <span className={s.clock}>{elapsed.toFixed(1)}s · 4 tools</span>
      </footer>
    </section>
  );
}
