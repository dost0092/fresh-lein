"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import s from "./deal.module.css";

const HOLD_MS = 700;

/** A short, dry "thunk": low sine + a click of filtered noise. Quiet by design. */
function thunk() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.18);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const n = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const ng = ctx.createGain();
    f.type = "bandpass"; f.frequency.value = 1800;
    ng.gain.value = 0.08;
    n.buffer = buf; n.connect(f).connect(ng).connect(ctx.destination); n.start(t);
    setTimeout(() => ctx.close(), 400);
  } catch { /* audio unavailable */ }
}

/**
 * Press and hold to approve and dispatch. ⌘/Ctrl + Enter does the same in one stroke.
 * Nothing is sent until the hold completes — release early and nothing happens.
 */
export function HoldToStamp({ count, busy, onStamp }: { count: number; busy: boolean; onStamp: () => void }) {
  const [p, setP] = useState(0);
  const raf = useRef(0);
  const start = useRef(0);
  const disabled = busy || count === 0;

  const fire = useCallback(() => { thunk(); onStamp(); }, [onStamp]);

  const tick = useCallback(() => {
    const v = Math.min(1, (performance.now() - start.current) / HOLD_MS);
    setP(v);
    if (v >= 1) { setP(0); fire(); return; }
    raf.current = requestAnimationFrame(tick);
  }, [fire]);

  const down = () => { if (disabled) return; start.current = performance.now(); raf.current = requestAnimationFrame(tick); };
  const up = () => { cancelAnimationFrame(raf.current); setP(0); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !disabled) { e.preventDefault(); fire(); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); cancelAnimationFrame(raf.current); };
  }, [disabled, fire]);

  return (
    <button
      className={s.hold}
      disabled={disabled}
      onPointerDown={down} onPointerUp={up} onPointerLeave={up} onPointerCancel={up}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat && !(e.metaKey || e.ctrlKey)) { e.preventDefault(); down(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") up(); }}
      aria-label={`Hold to approve and dispatch ${count}`}
    >
      <span className={s.holdFill} style={{ transform: `scaleX(${p})` }} />
      <span className={s.holdLabel}>
        {busy ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="approve" size="sm" />}
        {busy ? "Dispatching…" : count ? `Hold to stamp ${count}` : "Nothing to stamp"}
        {!busy && count > 0 && <span className={s.holdKbd}>⌘↵</span>}
      </span>
    </button>
  );
}

/** The seal that lands on the batch. */
export function Seal({ show, count, demo, onDone }: { show: boolean; count: number; demo: boolean; onDone: () => void }) {
  const reduce = useReducedMotion();
  useEffect(() => {
    if (!show) return;
    const t = setTimeout(onDone, 1900);
    return () => clearTimeout(t);
  }, [show, onDone]);
  const now = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";
  return (
    <AnimatePresence>
      {show && (
        <motion.div className={s.sealWrap} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} aria-live="polite">
          <motion.div
            className={`${s.seal} ${demo ? s.sealDemo : ""}`}
            initial={reduce ? { opacity: 0 } : { scale: 1.9, rotate: -14, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { scale: 1, rotate: -7, opacity: 1 }}
            transition={reduce ? { duration: 0.1 } : { type: "spring", stiffness: 700, damping: 22, mass: 0.6 }}
          >
            <span className={s.sealTop}>{demo ? "Demo · nothing sent" : "FreshLien"}</span>
            <strong>{demo ? "Verified · not dispatched" : "Verified & dispatched"}</strong>
            <span className={s.sealBottom}><span className="num">{count}</span> {count === 1 ? "email" : "emails"} · <span className="num">{now}</span></span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
