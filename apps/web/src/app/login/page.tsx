"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { AuthShell } from "@/components/auth/AuthShell";
import { useProfile } from "@/components/app/useProfile";
import { hasSupabase } from "@/lib/supabase/config";
import { supabaseBrowser } from "@/lib/supabase/client";
import { EMAIL_RE } from "@/lib/validate";
import s from "@/components/auth/auth.module.css";

// Email + password, or a one-time sign-in link. Without accounts connected the workspace
// lives in this browser and Continue just opens it.
export default function LoginPage() {
  const router = useRouter();
  const { profile } = useProfile();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState<"" | "password" | "link">("");
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [next, setNext] = useState("/app");
  const invalid = touched && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = q.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
    if (q.get("error") === "link") setError("That link has expired or was already used. Sign in again.");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (!EMAIL_RE.test(email.trim())) return;
    const db = supabaseBrowser();
    if (!db) { setBusy("password"); router.push(next); return; }
    if (!password) { setError("Enter your password, or get a sign-in link by email."); return; }
    setBusy("password");
    const { error: err } = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy("");
    if (err) { setError(/confirm/i.test(err.message) ? "Confirm your email first: open the link we sent you." : "That email and password don't match."); return; }
    router.push(next);
    router.refresh();
  }

  async function sendLink() {
    setTouched(true);
    setError("");
    if (!EMAIL_RE.test(email.trim())) return;
    const db = supabaseBrowser();
    if (!db) return;
    setBusy("link");
    const { error: err } = await db.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    setBusy("");
    if (err) { setError(/not found|signups not allowed/i.test(err.message) ? "No account with that email yet. Start free instead." : err.message); return; }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell goal="" name={profile.name}>
        <div className={`${s.form} fade-up`}>
          <span className="label-mono">Sign-in link sent</span>
          <h1 className={s.title} style={{ marginTop: 12 }}>Check your <em>inbox.</em></h1>
          <p className="muted" style={{ margin: 0 }}>Open the link we sent to <b style={{ color: "var(--fg)" }}>{sentTo}</b> on this device to sign in.</p>
          <button type="button" className="btn btn-outline btn-lg" onClick={() => setSentTo("")}>Back</button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell goal={profile.offer ? profile.offer.slice(0, 80) : ""} name={profile.name}>
      <form className={`${s.form} fade-up`} onSubmit={submit} noValidate>
        <div>
          <span className="label-mono">Welcome back</span>
          <h1 className={s.title} style={{ marginTop: 12 }}>Back to the <em>cockpit.</em></h1>
        </div>
        <label className="field">
          <span className="label">Work email</span>
          <input
            className="input" type="email" inputMode="email" required value={email} placeholder="you@company.com" autoFocus autoComplete="email"
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "login-email-err" : undefined}
            onChange={(e) => setEmail(e.target.value)} onBlur={() => email && setTouched(true)}
          />
          {invalid && <span id="login-email-err" className="field-error"><Icon name="alert" size="sm" />Enter a full email address, like you@company.com.</span>}
        </label>
        {hasSupabase && (
          <label className="field">
            <span className="label">Password</span>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" placeholder="Your password" />
          </label>
        )}
        {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{error}</p>}
        <button className="btn btn-signal btn-lg" type="submit" disabled={Boolean(busy)}>
          {busy === "password" ? <><Icon name="loader" size="md" className="spin" /> Opening your workspace…</> : <>{hasSupabase ? "Log in" : "Continue"} <ArrowIcon size={11} /></>}
        </button>
        {hasSupabase ? (
          <button type="button" className="btn btn-ghost" onClick={sendLink} disabled={Boolean(busy)}>
            {busy === "link" ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="mail" size="sm" />}Email me a sign-in link instead
          </button>
        ) : (
          <p className="field-help" style={{ margin: 0 }}><Icon name="info" size="sm" />Your workspace is saved in this browser.</p>
        )}
        <div className={s.or}>New here</div>
        <Link href="/signup" className="btn btn-outline btn-lg">Start free</Link>
      </form>
    </AuthShell>
  );
}
