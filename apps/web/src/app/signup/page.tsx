"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { EMAIL_RE } from "@/lib/validate";
import { AuthShell } from "@/components/auth/AuthShell";
import { useProfile } from "@/components/app/useProfile";
import { hasSupabase } from "@/lib/supabase/config";
import { supabaseBrowser } from "@/lib/supabase/client";
import s from "@/components/auth/auth.module.css";

// Creates the account (email + password, confirmed by email) when accounts are connected;
// otherwise saves the profile in this browser and continues to onboarding.
export default function SignupPage() {
  const router = useRouter();
  const { profile, save } = useProfile();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const emailBad = touched && !EMAIL_RE.test(email.trim());
  const passwordBad = hasSupabase && touched && password.length < 8;

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setGoal(q.get("prompt") ?? "");
    setPlan(q.get("plan") ?? "");
  }, []);

  function nextPath() {
    const next = new URLSearchParams();
    if (goal) next.set("prompt", goal);
    if (plan) next.set("plan", plan);
    return `/app/welcome${next.toString() ? `?${next}` : ""}`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (!name.trim() || !EMAIL_RE.test(email.trim()) || (hasSupabase && password.length < 8)) return;
    setBusy(true);
    save({ ...profile, name: name.trim(), email: email.trim() });

    const db = supabaseBrowser();
    if (!db) { router.push(nextPath()); return; }

    const { data, error: err } = await db.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath())}` },
    });
    setBusy(false);
    if (err) { setError(/registered|exists/i.test(err.message) ? "There's already an account with this email. Log in instead." : err.message); return; }
    if (data.session) { router.push(nextPath()); router.refresh(); return; }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell goal={goal}>
        <div className={`${s.form} fade-up`}>
          <p className={s.eyebrow}>One more step</p>
          <h1 className={s.title}>Check your <em>inbox.</em></h1>
          <p className="muted" style={{ margin: 0 }}>We sent a confirmation link to <b style={{ color: "var(--fg)" }}>{sentTo}</b>. Open it on this device and your workspace opens.</p>
          <button type="button" className="btn btn-outline btn-lg" onClick={() => setSentTo("")}>Use a different email</button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell goal={goal}>
      <form className={`${s.form} fade-up`} onSubmit={submit} noValidate>
        <div>
          <p className={s.eyebrow}>Your first campaign is free</p>
          <h1 className={s.title}>Let’s get you <em>replies.</em></h1>
          <p className={s.sub}>Two minutes to set up. Nothing is sent until you approve it.</p>
        </div>
        <label className="field">
          <span className="label">Your name</span>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" autoFocus autoComplete="name" aria-invalid={(touched && !name.trim()) || undefined} />
          {touched && !name.trim() && <span className="field-error"><Icon name="alert" size="sm" />Add your name so emails come from a real person.</span>}
        </label>
        <label className="field">
          <span className="label">Work email</span>
          <input className="input" type="email" inputMode="email" required value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => email && setTouched(true)} placeholder="jane@company.com" autoComplete="email" aria-invalid={emailBad || undefined} aria-describedby={emailBad ? "signup-email-err" : undefined} />
          {emailBad && <span id="signup-email-err" className="field-error"><Icon name="alert" size="sm" />Enter a full email address, like jane@company.com.</span>}
        </label>
        {hasSupabase && (
          <label className="field">
            <span className="label">Password</span>
            <input className="input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" aria-invalid={passwordBad || undefined} />
            {passwordBad && <span className="field-error"><Icon name="alert" size="sm" />Use at least 8 characters.</span>}
          </label>
        )}
        <label className="field">
          <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
          <input className="input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Seed investors for my fintech…" />
        </label>
        {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{error}</p>}
        <button className="btn btn-signal btn-lg" type="submit" disabled={busy}>{busy ? <><Icon name="loader" size="md" className="spin" /> Setting up…</> : <>Create my workspace <ArrowIcon size={11} /></>}</button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Already have an account? <Link href="/login" className="link" style={{ fontWeight: 500 }}>Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
