"use client";

import { BLOCKED_MESSAGE } from "@/lib/blocked";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { AuthShell } from "@/components/auth/AuthShell";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { CodeStep, NO_ACCOUNT, sendCode } from "@/components/auth/EmailCode";
import { hasSupabase } from "@/lib/supabase/config";
import { EMAIL_RE } from "@/lib/validate";
import s from "@/components/auth/auth.module.css";

// Log in only: Google, or a 6-digit code sent by email. No passwords, and no self-serve
// sign-up: new people book a demo and are given an account after the call.
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [next, setNext] = useState("/app");
  const invalid = touched && !EMAIL_RE.test(email.trim());

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const n = q.get("next");
    if (n && n.startsWith("/") && !n.startsWith("//")) setNext(n);
    const why: Record<string, string> = {
      link: "That sign-in link has expired or was already used. Sign in again.",
      browser: "Sign-in has to finish in the same browser it started in. Try again here.",
      cancelled: "Google sign-in was cancelled. You can try again or use your email.",
      provider: "Google couldn't sign you in just now. Try again, or use your email.",
      blocked: BLOCKED_MESSAGE,
    };
    const e = q.get("error");
    if (e) setError(why[e] ?? why.link);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setError("");
    if (!EMAIL_RE.test(email.trim())) return;
    if (!hasSupabase) { setBusy(true); router.push(next); return; }
    setBusy(true);
    const err = await sendCode(email.trim(), { create: false });
    setBusy(false);
    if (err === NO_ACCOUNT) { router.replace("/demo"); return; }
    if (err) { setError(err); return; }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <AuthShell goal="">
        <CodeStep
          email={sentTo}
          onBack={() => setSentTo("")}
          resend={async () => {
            const err = await sendCode(sentTo, { create: false });
            if (err !== NO_ACCOUNT) return err;
            router.replace("/demo");
            return "";
          }}
          onDone={() => { router.push(next); router.refresh(); }}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell goal="">
      <form className={`${s.form} fade-up`} onSubmit={submit} noValidate>
        <div>
          <p className={s.eyebrow}>Log in</p>
          <h1 className={s.title}>Welcome <em>back.</em></h1>
          <p className={s.sub}>{hasSupabase ? "Sign in to your workspace. New here? Continue with Google to choose a demo time." : "Your replies, drafts and campaigns are where you left them."}</p>
        </div>
        <GoogleButton next={next} />
        <label className="field">
          <span className="label">Work email</span>
          <input
            className="input" type="email" inputMode="email" required value={email} placeholder="you@company.com" autoFocus autoComplete="email"
            aria-invalid={invalid || undefined} aria-describedby={invalid ? "login-email-err" : undefined}
            onChange={(e) => setEmail(e.target.value)} onBlur={() => email && setTouched(true)}
          />
          {invalid && <span id="login-email-err" className="field-error"><Icon name="alert" size="sm" />Enter a full email address, like you@company.com.</span>}
        </label>
        {error && <p className="field-error" role="alert" style={{ margin: 0 }}><Icon name="alert" size="sm" /><span>{error}</span></p>}
        <button className="btn btn-signal btn-lg" type="submit" disabled={busy}>
          {busy ? <><Icon name="loader" size="md" className="spin" /> Sending your code…</> : <>{hasSupabase ? "Email me a sign-in code" : "Continue"} <ArrowIcon size={11} /></>}
        </button>
        {!hasSupabase && <p className="field-help" style={{ margin: 0 }}><Icon name="info" size="sm" />Accounts aren&apos;t connected on this server yet.</p>}
        <div className={s.or}>Don’t have an account?</div>
        <Link href="/demo" className="btn btn-outline btn-lg">Book a demo</Link>
      </form>
    </AuthShell>
  );
}
