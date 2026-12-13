"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import type { IntakeResult } from "@/lib/types";
import { boardFromIntake } from "./state";
import s from "./deal.module.css";

const MAX = 4 * 1024 * 1024;
const EXT = /\.(pdf|pptx|docx|txt|md)$/i;
const ACCEPT = ".pdf,.pptx,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown";

type Mode = "file" | "link" | "ask";
const MODES: { id: Mode; icon: IconName; label: string }[] = [
  { id: "file", icon: "file-up", label: "Upload" },
  { id: "link", icon: "integrations", label: "Website" },
  { id: "ask", icon: "agent", label: "Describe" },
];

const GOALS: { label: string; icon: IconName; text: string }[] = [
  { label: "Investors", icon: "raise", text: "Find angels and seed funds that back companies like mine: " },
  { label: "Buyers", icon: "home", text: "Find cash buyers and small funds for my property in " },
  { label: "Customers", icon: "target", text: "Find companies that need what we sell: " },
  { label: "Partners", icon: "partners", text: "Find partners who could resell or integrate " },
  { label: "Lenders", icon: "budget", text: "Find private lenders for my deal: " },
];

const FLOW: { icon: IconName; title: string; body: string }[] = [
  { icon: "research", title: "Reads it", body: "Company, market, stage" },
  { icon: "people", title: "Finds the people", body: "Real names, checked emails" },
  { icon: "approve", title: "You approve", body: "Then it sends and follows up" },
];

/** Which board the canvas opens on. */
export const ACTIVE_BOARD = "fl-active-board";

/**
 * Screen 1: one panel, three ways in. A deck or document, a website, or a sentence for the agent.
 * The same panel is the front page: there it reads the file, then opens the app on it.
 */
/** `hero`: the compact card that sits beside the front-page headline, without its own backdrop. */
export function DropZone({ onReady, landing = false, hero = false }: { onReady?: (boardId: string) => void; landing?: boolean; hero?: boolean }) {
  const ws = useWorkspace();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("file");
  const [over, setOver] = useState(false);
  const [url, setUrl] = useState("");
  const [ask, setAsk] = useState("");
  const [working, setWorking] = useState<{ label: string; kind: "file" | "link" } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const askRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!working) return;
    setElapsed(0);
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, [working]);

  async function run(body: BodyInit, label: string, kind: "file" | "link") {
    setErr(""); setWorking({ label, kind });
    try {
      const res = await fetch("/api/intake", { method: "POST", body, headers: kind === "link" ? { "Content-Type": "application/json" } : undefined });
      const out = await res.json() as IntakeResult & { error?: string };
      if (!res.ok) throw new Error(out.error ?? "Couldn't read that.");
      const board = boardFromIntake(out);
      ws.addBoard(board);
      if (onReady) onReady(board.id);
      else {
        try { localStorage.setItem(ACTIVE_BOARD, board.id); } catch { /* storage unavailable */ }
        // On the front page the result opens as a public preview; the app is invite-only.
        router.push(hero ? "/preview" : "/app/canvas");
      }
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setWorking(null);
    }
  }

  function file(f?: File | null) {
    if (!f) return;
    if (!EXT.test(f.name)) return setErr("Use a PDF, PowerPoint (.pptx), Word (.docx) or text file. Or paste your website.");
    if (f.size > MAX) return setErr("That file is over 4 MB. Export a smaller PDF, or paste your website instead.");
    const fd = new FormData();
    fd.append("file", f);
    run(fd, f.name, "file");
  }

  function goAsk() {
    const text = ask.trim();
    if (!text) return;
    if (hero) router.push(`/book?${new URLSearchParams({ note: text })}`);
    else router.push(`/app/agent?prompt=${encodeURIComponent(text)}`);
  }

  function pickGoal(text: string) {
    setAsk(text);
    requestAnimationFrame(() => { const el = askRef.current; if (el) { el.focus(); el.setSelectionRange(text.length, text.length); } });
  }

  // A soft light follows the pointer across the card.
  function glow(e: React.PointerEvent<HTMLDivElement>) {
    const el = card.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const Title = landing ? "h1" : "h2";
  const steps = working
    ? [working.kind === "file" ? "Reading your file" : "Reading your website", "Finding the company", "Matching the right people", "Building your canvas"]
    : [];
  const at = elapsed < 6 ? 0 : elapsed < 18 ? 1 : elapsed < 45 ? 2 : 3;

  return (
    <div className={hero ? s.dropHero : `${s.dropPage} ${landing ? s.dropLanding : ""}`}>
      {!hero && <div className={s.dropBg} aria-hidden="true"><span className={s.orbA} /><span className={s.orbB} /></div>}

      {landing && <span className={`${s.dropKicker} fade-up`}><span className="dot dot-live" /><span className={s.shine}>Free to start · 100 people found, 5 emailed</span></span>}

      <div
        ref={card}
        className={`${s.drop} ${over ? s.dropOver : ""} ${working ? s.dropBusy : ""} fade-up`}
        onPointerMove={glow}
        onDragOver={(e) => { e.preventDefault(); if (!working) { setOver(true); setMode("file"); } }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!working) file(e.dataTransfer.files?.[0]); }}
      >
        {!working && (
          <div className={s.modes} role="tablist" aria-label="How to start" style={{ "--i": MODES.findIndex((m) => m.id === mode) } as React.CSSProperties}>
            <span className={s.modeThumb} aria-hidden="true" />
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={s.mode}
                data-on={mode === m.id}
                onClick={() => { setMode(m.id); setErr(""); }}
              >
                <Icon name={m.icon} size="sm" />{m.label}
              </button>
            ))}
          </div>
        )}

        <div className={s.dropZone} data-mode={working ? "busy" : mode}>
          {working ? (
            <div className={s.dropInner} aria-live="polite">
              <Docs busy />
              <Title className={s.dropTitle}>Reading {working.label.length > 30 ? `${working.label.slice(0, 28)}…` : working.label}</Title>
              <ol className={s.steps}>
                {steps.map((st, i) => (
                  <li key={st} data-on={i === at} data-done={i < at}>
                    <span className={s.stepDot}>{i < at ? <Icon name="check" size="xs" /> : i === at ? <Icon name="loader" size="xs" className="spin" /> : null}</span>
                    {st}
                  </li>
                ))}
              </ol>
              <span className={`num ${s.timer}`}>{mmss} · usually 30–90 seconds</span>
            </div>
          ) : mode === "file" ? (
            <div className={s.dropInner} key="file">
              <Docs />
              <Title className={s.dropTitle}>{over ? <>Release to <span className={`serif ${s.accent}`}>read it</span></> : <>Drop your <span className={`serif ${s.accent}`}>pitch deck</span></>}</Title>
              <p className={s.dropSub}>Or any company document. FreshLien reads it, sets up the search and puts real matches on your canvas.</p>
              <div className={s.pickRow}>
                <button className={`btn btn-signal ${s.pickBtn} ${s.shineBtn}`} onClick={() => input.current?.click()}><Icon name="upload" size="md" />Choose a file</button>
                <span className={s.pickHint}>or drag it anywhere here</span>
              </div>
              <ul className={s.types} aria-label="Accepted files">
                {["PDF", "PowerPoint", "Word", "Text"].map((t) => <li key={t}>{t}</li>)}
                <li className={s.typesNote}>up to 4 MB</li>
              </ul>
              <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { file(e.target.files?.[0]); e.target.value = ""; }} />
            </div>
          ) : mode === "link" ? (
            <div className={s.dropInner} key="link">
              <span className={s.dropIcon}><Icon name="integrations" size="lg" /></span>
              <Title className={s.dropTitle}>Paste your <span className={`serif ${s.accent}`}>website</span></Title>
              <p className={s.dropSub}>No deck yet? Your homepage is enough. FreshLien reads the company, its market and stage, then finds who to talk to.</p>
              <form className={s.urlRow} onSubmit={(e) => { e.preventDefault(); if (url.trim()) run(JSON.stringify({ url: url.trim() }), url.trim(), "link"); }}>
                <span className={s.urlPrefix}>https://</span>
                <input className={s.urlInput} value={url} onChange={(e) => setUrl(e.target.value.replace(/^https?:\/\//i, ""))} placeholder="yourcompany.com" aria-label="Your website" inputMode="url" autoComplete="url" autoFocus />
                <button className="btn btn-signal" type="submit" disabled={!url.trim()}>Read it <Icon name="arrow-right" size="xs" /></button>
              </form>
              <p className={s.hint}>Works with any public company site, landing page or product page.</p>
            </div>
          ) : (
            <div className={s.dropInner} key="ask">
              <span className={s.dropIcon}><Icon name="agent" size="lg" /></span>
              <Title className={s.dropTitle}>Tell the agent <span className={`serif ${s.accent}`}>who you need</span></Title>
              <p className={s.dropSub}>One sentence is enough. It plans the search, finds the people and drafts the emails for you to approve.</p>
              <div className={s.goals}>
                {GOALS.map((g) => (
                  <button key={g.label} type="button" className={s.goal} onClick={() => pickGoal(g.text)}><Icon name={g.icon} size="xs" />{g.label}</button>
                ))}
              </div>
              <form className={s.askBox} onSubmit={(e) => { e.preventDefault(); goAsk(); }}>
                <textarea
                  ref={askRef}
                  className={s.askInput}
                  value={ask}
                  onChange={(e) => setAsk(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); goAsk(); } }}
                  placeholder="Find 50 seed funds in London that back B2B software…"
                  aria-label="Describe who you need"
                  rows={2}
                />
                <button className="btn btn-signal btn-sm" type="submit" disabled={!ask.trim()}>{hero ? "Plan it on a call" : "Ask the agent"} <Icon name="arrow-right" size="xs" /></button>
              </form>
            </div>
          )}
          {err && <p className={s.err} role="alert"><Icon name="alert" size="sm" />{err}</p>}
        </div>
      </div>

      {!hero && <ol className={s.howFlow} aria-label="What happens next">
        {FLOW.map((f, i) => (
          <li key={f.title}>
            <span className={s.flowIcon}><Icon name={f.icon} size="sm" /></span>
            <span className={s.flowText}><strong>{f.title}</strong><small>{f.body}</small></span>
            {i < FLOW.length - 1 && <i className={s.flowLine} aria-hidden="true" style={{ "--d": `${i * 1.2}s` } as React.CSSProperties} />}
          </li>
        ))}
      </ol>}

      <div className={s.dropFoot}>
        <span><Icon name="shield" size="sm" />Nothing sends until you approve</span>
        {ws.boards.length > 0 && <Link href={hero ? "/preview" : "/app/canvas"}>{hero ? "See your preview" : landing ? "Open your canvas" : "Back to canvas"} <Icon name="arrow-right" size="xs" /></Link>}
      </div>
    </div>
  );
}

/** Three documents fanned out. They spread when a file is dragged over, and scan while reading. */
function Docs({ busy = false }: { busy?: boolean }) {
  return (
    <div className={`${s.docs} ${busy ? s.docsBusy : ""}`} aria-hidden="true">
      <span className={s.doc} data-pos="l"><b>PPTX</b></span>
      <span className={s.doc} data-pos="r"><b>DOCX</b></span>
      <span className={s.doc} data-pos="c"><Icon name={busy ? "research" : "file-up"} size="md" /><b>PDF</b></span>
    </div>
  );
}
