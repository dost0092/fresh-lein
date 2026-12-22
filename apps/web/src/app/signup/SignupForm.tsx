"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { EMAIL_RE } from "@/lib/validate";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { CodeStep, sendCode } from "@/components/auth/EmailCode";
import { useProfile } from "@/components/app/useProfile";
import { hasSupabase } from "@/lib/supabase/config";
import s from "@/components/auth/auth.module.css";

// Creates the account with Google or a 6-digit email code. No passwords.
export function SignupForm() {
  const router = useRouter();
  const { profile, save } = useProfile();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState("");
  const [after, setAfter] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const emailBad = touched && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setGoal(q.get("prompt") ?? "");
    setPlan(q.get("plan") ?? "");
    const n = q.get("next");
    if (n && n.startsWith("/app") && !n.includes("\\")) setAfter(n);
  }, []);

  function nextPath() {
    if (after) return after;
    const next = new URLSearchParams();
    if (goal) next.set("prompt", goal);
    if (plan) next.set("plan", plan);
    return `/app/welcome${next.toString() ? `?${next}` : ""}`;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (!name.trim() || !EMAIL_RE.test(email.trim())) return;
    save({ ...profile, name: name.trim(), email: email.trim() });
    if (goal.trim()) try { sessionStorage.setItem("fl:prompt", goal.trim().slice(0, 1200)); } catch { /* they can type it again */ }
    if (!hasSupabase) { setError("Accounts aren't connected on this server yet."); return; }
    setBusy(true);
    const err = await sendCode(email.trim(), { create: true, name: name.trim() });
    setBusy(false);
    if (err) { setError(err); return; }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell goal={goal}>
        <CodeStep
          email={sentTo}
          onBack={() => setSentTo("")}
          resend={() => sendCode(sentTo, { create: true, name: name.trim() })}
          onDone={() => { router.push(nextPath()); router.refresh(); }}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell goal={goal}>
      <form className={`${s.form} fade-up`} onSubmit={submit} noValidate>
        <div>
          <p className={s.eyebrow}>100 emails free</p>
          <h1 className={s.title}>Let’s get you <em>replies.</em></h1>
          <p className={s.sub}>No card needed. Send us your first campaign today and our team sets it up within 1 day.</p>
        </div>
        <GoogleButton next={after || "/app"} label="Sign up with Google" />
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
        <label className="field">
          <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
          <input className="input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Recruiters for my AI note-taking tool…" />
        </label>
        {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" />{error}</p>}
        <button className="btn btn-signal btn-lg" type="submit" disabled={busy}>{busy ? <><Icon name="loader" size="md" className="spin" /> Sending your code…</> : <>Email me a code <ArrowIcon size={11} /></>}</button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Already have an account? <Link href="/login" className="link" style={{ fontWeight: 500 }}>Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
