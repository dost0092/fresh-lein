"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { EMAIL_RE } from "@/lib/validate";
import { AuthShell } from "@/components/auth/AuthShell";
import { useProfile } from "@/components/app/useProfile";
import s from "@/components/auth/auth.module.css";

// Accounts are in preview: this saves the profile in this browser and continues to onboarding.
// TODO: replace with Supabase sign-up (magic link) once accounts are wired.
export default function SignupPage() {
  const router = useRouter();
  const { profile, save } = useProfile();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");
  const [plan, setPlan] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const emailBad = touched && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setGoal(q.get("prompt") ?? "");
    setPlan(q.get("plan") ?? "");
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!name.trim() || !EMAIL_RE.test(email.trim())) return;
    setBusy(true);
    save({ ...profile, name: name.trim(), email: email.trim() });
    const next = new URLSearchParams();
    if (goal) next.set("prompt", goal);
    if (plan) next.set("plan", plan);
    router.push(`/app/welcome${next.toString() ? `?${next}` : ""}`);
  }

  return (
    <AuthShell goal={goal} name={name}>
      <form className={`${s.form} fade-up`} onSubmit={submit} noValidate>
        <div>
          <span className="label-mono">Your first campaign is free</span>
          <h1 className={s.title} style={{ marginTop: 12 }}>Let’s get you <em>replies.</em></h1>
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
        <label className="field">
          <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
          <input className="input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Seed investors for my fintech…" />
        </label>
        <button className="btn btn-signal btn-lg" type="submit" disabled={busy}>{busy ? <><Icon name="loader" size="md" className="spin" /> Setting up…</> : <>Create my workspace <ArrowIcon size={11} /></>}</button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Already flying with us? <Link href="/login" className="link" style={{ fontWeight: 500 }}>Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
