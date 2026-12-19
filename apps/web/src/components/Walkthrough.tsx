"use client";

import { useEffect, useRef, useState } from "react";
import type { Tutorial } from "./tutorials";
import { Icon } from "@/components/Icon";
import s from "./walkthrough.module.css";

// The product walkthrough: one recorded run of the real app on sample data, from goal to booked call.
// It plays inline where people come to learn (the landing section) and in a dialog from anywhere
// else ("Watch how it works" buttons, the app's Guide, the command palette).

import { WALKTHROUGH } from "./film";
export { WALKTHROUGH };
export const WALKTHROUGH_CHAPTERS = [
  { at: 0, title: "Choose a niche", line: "Start with dental practices." },
  { at: 4, title: "Review contacts", line: "Check the business and role." },
  { at: 7, title: "Offer a demo", line: "Review the sample email." },
  { at: 9.5, title: "Set the pace", line: "Check your daily limit." },
  { at: 19, title: "Review a reply", line: "Follow up with the practice manager." },
];
const overview: Tutorial = {
  ...WALKTHROUGH,
  title: "Inside Autopilot",
  description: "AI receptionist outreach for dental clinics",
  chapters: WALKTHROUGH_CHAPTERS,
};

const OPEN = "fl:walkthrough";

/** Opens the walkthrough dialog from anywhere, optionally at a chapter. */
export function openWalkthrough(at = 0, tutorial = overview) {
  window.dispatchEvent(new CustomEvent(OPEN, { detail: { at, tutorial } }));
}

/** Pauses every video and audio on the page except `keep`, so only one ever has sound. */
function pauseOthers(keep?: HTMLMediaElement | null) {
  document.querySelectorAll<HTMLMediaElement>("video, audio").forEach((m) => { if (m !== keep && !m.paused) m.pause(); });
}

const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

/** The video with its chapters. `autoPlay` starts it (the dialog); inline it waits for a click. */
export function WalkthroughPlayer({ tutorial = overview, autoPlay = false, start = 0, layout = "side" }: { tutorial?: Tutorial; autoPlay?: boolean; start?: number; layout?: "side" | "below" }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(autoPlay);
  const [now, setNow] = useState(start);

  useEffect(() => {
    const v = video.current;
    if (!v || !autoPlay) return;
    v.currentTime = start;
    void v.play().catch(() => setStarted(false));
  }, [autoPlay, start]);

  function play(at?: number) {
    const v = video.current;
    if (!v) return;
    if (at !== undefined) v.currentTime = at;
    setStarted(true);
    void v.play().catch(() => { /* the browser refused autoplay; the controls are there */ });
  }

  const current = tutorial.chapters.reduce((n, c, i) => (now >= c.at ? i : n), 0);

  return (
    <div className={s.player} data-layout={layout}>
      <div className={s.screen}>
        <video
          ref={video}
          src={tutorial.src}
          poster={tutorial.poster}
          preload={autoPlay ? "auto" : "none"}
          controls={started}
          playsInline
          onPlay={(e) => { pauseOthers(e.currentTarget); setStarted(true); }}
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
          aria-label={tutorial.title}
        >
          {tutorial.captions && <track kind="captions" src={tutorial.captions} srcLang="en" label="English" />}
        </video>
        {!started && (
          <button type="button" className={s.cover} onClick={() => play()} aria-label={`Play ${tutorial.title}, ${tutorial.length}`}>
            <span className={s.playBtn}><Icon name="play" size="lg" /></span>
            <span className={s.coverText}><b>{tutorial.title}</b><small>{tutorial.length} · sample data, real app</small></span>
          </button>
        )}
      </div>
      <ol className={s.chapters} aria-label="Chapters">
        {tutorial.chapters.map((c, i) => (
          <li key={c.at}>
            <button type="button" className={s.chapter} data-on={(started && i === current) || undefined} onClick={() => play(c.at)}>
              <span className={s.chNum}>{String(i + 1).padStart(2, "0")}</span>
              <span className={s.chText}><b>{c.title}</b><small>{c.line}</small></span>
              <span className={s.chTime}>{clock(c.at)}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** A button that opens the walkthrough dialog. */
export function WatchButton({ className, children, at = 0, tutorial }: { className?: string; children?: React.ReactNode; at?: number; tutorial?: Tutorial }) {
  return (
    <button type="button" className={className ?? s.watch} onClick={() => openWalkthrough(at, tutorial)} aria-haspopup="dialog">
      {children ?? <><span className={s.watchIcon}><Icon name="play" size="xs" /></span>Watch how it works<span className={s.watchLen}>{WALKTHROUGH.length}</span></>}
    </button>
  );
}

/** The dialog, mounted once at the root so any page can open it. */
export function WalkthroughDialog() {
  const [open, setOpen] = useState<{ at: number; tutorial: Tutorial } | null>(null);
  const back = useRef<HTMLElement | null>(null);
  const box = useRef<HTMLDivElement>(null);

  // Site-wide: when any video starts, pause the rest, so two films never talk over each other.
  useEffect(() => {
    const onPlay = (e: Event) => { if (e.target instanceof HTMLMediaElement) pauseOthers(e.target); };
    document.addEventListener("play", onPlay, true);
    return () => document.removeEventListener("play", onPlay, true);
  }, []);

  useEffect(() => {
    const on = (e: Event) => {
      back.current = document.activeElement as HTMLElement | null;
      pauseOthers();
      const detail = (e as CustomEvent<{ at: number; tutorial: Tutorial }>).detail;
      setOpen({ at: detail?.at ?? 0, tutorial: detail?.tutorial ?? overview });
    };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => box.current?.focus());
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() { setOpen(null); back.current?.focus(); }

  if (!open) return null;
  return (
    <div className={s.scrim} onClick={close}>
      <div ref={box} className={s.dialog} role="dialog" aria-modal="true" aria-labelledby="walkthrough-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <header className={s.dialogHead}>
          <div>
            <h2 id="walkthrough-title">{open.tutorial.title}</h2>
            <p>{open.tutorial.description} · {open.tutorial.length} · Sample data</p>
          </div>
          <button type="button" className={s.close} onClick={close} aria-label="Close"><Icon name="x" size="sm" /></button>
        </header>
        <WalkthroughPlayer key={open.tutorial.src} tutorial={open.tutorial} autoPlay start={open.at} layout="below" />
      </div>
    </div>
  );
}
