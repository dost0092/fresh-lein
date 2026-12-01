"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { AuthShell } from "@/components/auth/AuthShell";
import { useProfile } from "@/components/app/useProfile";
import s from "@/components/auth/auth.module.css";

import { EMAIL_RE } from "@/lib/validate";

// Accounts are in preview: the workspace lives in this browser.
// TODO: replace with Supabase magic-link sign-in.
export default function LoginPage() {
  const router = useRouter();
  const { profile } = useProfile();
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const invalid = touched && !EMAIL_RE.test(email.trim());

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim())) return;
    setBusy(true);
    router.push("/app");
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
        <button className="btn btn-signal btn-lg" type="submit" disabled={busy}>
          {busy ? <><Icon name="loader" size="md" className="spin" /> Opening your workspace…</> : <>Continue <ArrowIcon size={11} /></>}
        </button>
        <p className="field-help" style={{ margin: 0 }}><Icon name="info" size="sm" />Accounts are in preview. Your workspace is saved in this browser.</p>
        <div className={s.or}>New here</div>
        <Link href="/signup" className="btn btn-outline btn-lg">Start free</Link>
      </form>
    </AuthShell>
  );
}
