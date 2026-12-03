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
const TYPES: { icon: IconName; label: string }[] = [
  { icon: "file", label: "PDF" },
  { icon: "file", label: "PowerPoint" },
  { icon: "file", label: "Word" },
  { icon: "file", label: "Text" },
];

/** Which board the canvas opens on. */
export const ACTIVE_BOARD = "fl-active-board";

/**
 * Screen 1: one drop. No wizard — the deck, document or website answers every setup question.
 * The same panel is the front page: there it reads the file, then opens the app on it.
 */
export function DropZone({ onReady, landing = false }: { onReady?: (boardId: string) => void; landing?: boolean }) {
  const ws = useWorkspace();
  const router = useRouter();
  const [over, setOver] = useState(false);
  const [url, setUrl] = useState("");
  const [working, setWorking] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!working) return;
    setElapsed(0);
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 1000);
    return () => clearInterval(id);
  }, [working]);

  async function run(body: BodyInit, label: string, json: boolean) {
    setErr(""); setWorking(label);
    try {
      const res = await fetch("/api/intake", { method: "POST", body, headers: json ? { "Content-Type": "application/json" } : undefined });
      const out = await res.json() as IntakeResult & { error?: string };
      if (!res.ok) throw new Error(out.error ?? "Couldn't read that.");
      const board = boardFromIntake(out);
      ws.addBoard(board);
      if (onReady) onReady(board.id);
      else {
        try { localStorage.setItem(ACTIVE_BOARD, board.id); } catch { /* storage unavailable */ }
        router.push("/app");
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
    run(fd, f.name, false);
  }

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;
  const Title = landing ? "h1" : "h2";

  return (
    <div className={`${s.dropPage} ${landing ? s.dropLanding : ""}`}>
      <div className={s.dropBg} aria-hidden="true" />

      {landing && <span className={`${s.dropKicker} fade-up`}><span className="dot dot-live" />Free · 100 people found, 5 emailed</span>}

      <div
        className={`${s.drop} ${over ? s.dropOver : ""} ${working ? s.dropBusy : ""} fade-up`}
        onDragOver={(e) => { e.preventDefault(); if (!working) setOver(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!working) file(e.dataTransfer.files?.[0]); }}
      >
        <div className={s.dropZone}>
          {working ? (
            <div className={s.dropInner} aria-live="polite">
              <span className={s.dropIcon}><Icon name="loader" size="lg" className="spin" /></span>
              <Title className={s.dropTitle}>Reading {working.length > 36 ? `${working.slice(0, 34)}…` : working}</Title>
              <p className={s.dropSub}>Finding the company, setting up the search and matching people. Usually 30–90 seconds.</p>
              <span className={`num ${s.timer}`}>{mmss}</span>
            </div>
          ) : (
            <div className={s.dropInner}>
              <span className={s.dropIcon}><Icon name="file-up" size="lg" /></span>
              <Title className={s.dropTitle}>Drop your pitch deck</Title>
              <p className={s.dropSub}>Or any company document. FreshLien reads it, sets up the search and puts real matches on your canvas.</p>
              <ul className={s.types} aria-label="Accepted files">
                {TYPES.map((t) => <li key={t.label}><Icon name={t.icon} size="xs" />{t.label}</li>)}
                <li className={s.typesNote}>up to 4 MB</li>
              </ul>
              <div className={s.pickRow}>
                <button className="btn btn-primary" onClick={() => input.current?.click()}><Icon name="upload" size="md" />Choose a file</button>
                <span className={s.pickHint}>or drag it here</span>
              </div>
              <input ref={input} type="file" accept={ACCEPT} hidden onChange={(e) => { file(e.target.files?.[0]); e.target.value = ""; }} />
              <div className={s.or}><span>or paste your website</span></div>
              <form className={s.urlRow} onSubmit={(e) => { e.preventDefault(); if (url.trim()) run(JSON.stringify({ url: url.trim() }), url.trim(), true); }}>
                <Icon name="integrations" size="sm" />
                <input className={s.urlInput} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="yourcompany.com" aria-label="Your website" inputMode="url" autoComplete="url" />
                <button className="btn btn-signal btn-sm" type="submit" disabled={!url.trim()}>Go <Icon name="arrow-right" size="xs" /></button>
              </form>
            </div>
          )}
          {err && <p className={s.err} role="alert">{err}</p>}
        </div>
      </div>

      <div className={s.dropFoot}>
        <span><Icon name="shield" size="sm" />Nothing sends until you approve</span>
        <Link href="/app/agent">Rather describe it? Ask the agent <Icon name="arrow-right" size="xs" /></Link>
        {ws.boards.length > 0 && <Link href="/app">{landing ? "Open your canvas" : "Back to canvas"} <Icon name="arrow-right" size="xs" /></Link>}
      </div>
    </div>
  );
}
