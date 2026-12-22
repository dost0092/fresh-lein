"use client";

import { BLOCKED_MESSAGE, closeSiteNow, isBlockedEmail } from "@/lib/blocked";
import { useEffect, useRef, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { supabaseBrowser } from "@/lib/supabase/client";
import s from "./auth.module.css";

const LENGTH = 6;
export const NO_ACCOUNT = "No account with that email yet.";

/** Sends a one-time code to `email`. Signup creates the account; login only signs in existing ones. */
export async function sendCode(email: string, opts: { create: boolean; name?: string }): Promise<string> {
  if (isBlockedEmail(email)) { await closeSiteNow(email, "login"); return BLOCKED_MESSAGE; }
  const db = supabaseBrowser();
  if (!db) return "Accounts aren't connected on this server yet.";
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: opts.create, data: opts.name ? { name: opts.name } : undefined },
  });
  if (!error) return "";
  if (error.code === "signup_disabled" || error.code === "user_not_found" || /not found|signups not allowed/i.test(error.message)) return NO_ACCOUNT;
  if (/rate|seconds/i.test(error.message)) return "Please wait a minute before asking for another code.";
  return error.message;
}

/** Step two: the 6-digit code from the email. Paste-friendly, auto-submits when complete. */
export function CodeStep({ email, onBack, onDone, resend }: { email: string; onBack: () => void; onDone: () => void; resend: () => Promise<string> }) {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(45);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  // A code works once. Typing the last digit submits it, so a click on Continue must never send it again.
  const sent = useRef(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => { boxes.current[0]?.focus(); }, []);
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function verify(code: string) {
    const db = supabaseBrowser();
    if (!db || sent.current) return;
    sent.current = true;
    setBusy(true); setError("");
    const { error: err } = await db.auth.verifyOtp({ email, token: code, type: "email" });
    if (err) {
      sent.current = false;
      setBusy(false);
      setError(/expired/i.test(err.message) ? "That code is wrong or has expired. Check the latest email, or send a new one." : "That code isn't right. Check the latest email and try again.");
      setDigits(Array(LENGTH).fill(""));
      requestAnimationFrame(() => boxes.current[0]?.focus());
      return;
    }
    // Stays busy until the app opens.
    setOpening(true);
    onDone();
  }

  function fill(from: number, text: string) {
    const clean = text.replace(/\D/g, "").slice(0, LENGTH - from);
    if (!clean) return;
    const next = [...digits];
    clean.split("").forEach((d, i) => { next[from + i] = d; });
    setDigits(next);
    const at = Math.min(LENGTH - 1, from + clean.length);
    boxes.current[at]?.focus();
    if (next.every(Boolean)) void verify(next.join(""));
  }

  return (
    <div className={`${s.form} fade-up`}>
      <div>
        <p className={s.eyebrow}>Check your email</p>
        <h1 className={s.title}>Enter the <em>code.</em></h1>
        <p className={s.sub}>We sent a 6-digit code to <b style={{ color: "var(--fg)" }}>{email}</b>. It works for 10 minutes.</p>
      </div>
      <div className={s.code} role="group" aria-label="6-digit code">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { boxes.current[i] = el; }}
            className={s.codeBox}
            value={d}
            inputMode="numeric"
            autoComplete={i === 0 ? "one-time-code" : "off"}
            maxLength={LENGTH}
            aria-label={`Digit ${i + 1}`}
            disabled={busy}
            onChange={(e) => {
              const v = e.target.value;
              if (!v) { const n = [...digits]; n[i] = ""; setDigits(n); return; }
              fill(i, v);
            }}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === "ArrowLeft" && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === "ArrowRight" && i < LENGTH - 1) boxes.current[i + 1]?.focus();
            }}
            onPaste={(e) => { e.preventDefault(); fill(i, e.clipboardData.getData("text")); }}
          />
        ))}
      </div>
      {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{error}</p>}
      <button className="btn btn-signal btn-lg" type="button" disabled={busy || !digits.every(Boolean)} onClick={() => verify(digits.join(""))}>
        {busy ? <><Icon name="loader" size="md" className="spin" /> {opening ? "Opening your workspace…" : "Checking…"}</> : <>Continue <ArrowIcon size={11} /></>}
      </button>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 13.5 }}>
        <button type="button" className="link" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} disabled={busy} onClick={onBack}>Use a different email</button>
        <button
          type="button" className="link" style={{ background: "none", border: 0, padding: 0, cursor: cooldown ? "default" : "pointer", opacity: cooldown ? 0.5 : 1 }}
          disabled={busy || cooldown > 0}
          onClick={async () => { setError(""); const err = await resend(); if (err) setError(err); else setCooldown(45); }}
        >
          {cooldown ? `Resend in ${cooldown}s` : "Resend code"}
        </button>
      </div>
    </div>
  );
}
