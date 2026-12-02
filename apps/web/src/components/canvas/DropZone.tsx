"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { useWorkspace } from "@/lib/workspace";
import type { IntakeResult } from "@/lib/types";
import { boardFromIntake } from "./state";
import s from "./deal.module.css";

const MAX = 4 * 1024 * 1024;

/** Which board the canvas opens on. */
export const ACTIVE_BOARD = "fl-active-board";

/**
 * Screen 1: one dropzone. No wizard — the deck or URL answers every setup question.
 * The same panel is the front page's hero: there it reads the deck, then opens the app on it.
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
    if (!/\.pdf$/i.test(f.name) && f.type !== "application/pdf") return setErr("Decks need to be PDFs.");
    if (f.size > MAX) return setErr("That PDF is over 4 MB. Compress it, or paste your website instead.");
    const fd = new FormData();
    fd.append("file", f);
    run(fd, f.name, false);
  }

  const mmss = `${String(Math.floor(elapsed / 60)).padStart(2, "0")}:${String(elapsed % 60).padStart(2, "0")}`;

  return (
    <div className={`${s.dropPage} ${landing ? s.dropLanding : ""} dots`}>
      <div
        className={`${s.drop} ${over ? s.dropOver : ""} ${working ? s.dropBusy : ""}`}
        onDragOver={(e) => { e.preventDefault(); if (!working) setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!working) file(e.dataTransfer.files?.[0]); }}
      >
        <i className={s.tick} data-c="tl" /><i className={s.tick} data-c="tr" /><i className={s.tick} data-c="bl" /><i className={s.tick} data-c="br" />

        {working ? (
          <div className={s.dropInner} aria-live="polite">
            <Icon name="loader" size="lg" className="spin" />
            <h1 className={s.dropTitle}>Reading {working.length > 40 ? `${working.slice(0, 38)}…` : working}</h1>
            <p className={s.dropSub}>Reading the asset, configuring the search, matching people. Usually 30–90 seconds.</p>
            <span className={`num ${s.timer}`}>{mmss}</span>
          </div>
        ) : (
          <div className={s.dropInner}>
            <span className="label-mono">{landing ? "Free · 100 people found, 5 emailed" : "New board"}</span>
            <h1 className={s.dropTitle}>Drop your pitch deck</h1>
            <p className={s.dropSub}>PDF, up to 4 MB. FreshLien reads it, sets up the search and puts real matches on your canvas.</p>
            <button className="btn btn-primary" onClick={() => input.current?.click()}><Icon name="file-up" size="md" /> Choose PDF</button>
            <input ref={input} type="file" accept="application/pdf,.pdf" hidden onChange={(e) => file(e.target.files?.[0])} />
            <div className={s.or}><span>or paste your startup URL</span></div>
            <form className={s.urlRow} onSubmit={(e) => { e.preventDefault(); if (url.trim()) run(JSON.stringify({ url: url.trim() }), url.trim(), true); }}>
              <input className={s.urlInput} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="acme.com" aria-label="Startup URL" inputMode="url" autoComplete="url" />
              <button className="btn btn-ghost btn-sm" type="submit" disabled={!url.trim()}><Icon name="enter" size="sm" /> Go</button>
            </form>
          </div>
        )}
        {err && <p className={s.err} role="alert">{err}</p>}
      </div>

      <div className={s.dropFoot}>
        <span>{landing ? "Nothing sends until you approve." : "Nothing sends until you stamp a batch."}</span>
        <Link href="/app/agent">Rather describe it? Ask the agent <Icon name="arrow-right" size="xs" /></Link>
        {ws.boards.length > 0 && <Link href="/app">{landing ? "Open your canvas" : "Back to canvas"} <Icon name="arrow-right" size="xs" /></Link>}
      </div>
    </div>
  );
}
