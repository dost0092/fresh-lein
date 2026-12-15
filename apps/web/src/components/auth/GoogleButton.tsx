"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { hasSupabase } from "@/lib/supabase/config";
import { supabaseBrowser } from "@/lib/supabase/client";
import s from "./auth.module.css";

/** Continue with Google (Supabase OAuth). Hidden until accounts are connected. */
export function GoogleButton({ next = "/app", label = "Continue with Google" }: { next?: string; label?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!hasSupabase) return null;
  async function go() {
    const db = supabaseBrowser();
    if (!db) return;
    setBusy(true);
    setError("");
    const { error: err } = await db.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?via=google&next=${encodeURIComponent(next)}` },
    });
    if (err) { setBusy(false); setError(/not enabled|provider/i.test(err.message) ? "Google sign-in isn't switched on yet. Use your email for now." : err.message); }
  }
  return (
    <>
      <button type="button" className={`btn btn-outline btn-lg ${s.google}`} onClick={go} disabled={busy}>
        {busy ? <Icon name="loader" size="md" className="spin" /> : (
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
        )}
        {label}
      </button>
      {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{error}</p>}
      <div className={s.or}>or with email</div>
    </>
  );
}
