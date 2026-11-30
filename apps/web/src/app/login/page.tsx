"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { useProfile } from "@/components/app/useProfile";
import s from "@/components/auth/auth.module.css";

// Accounts are in preview: the workspace lives in this browser.
// TODO: replace with Supabase magic-link sign-in.
export default function LoginPage() {
  const router = useRouter();
  const { profile } = useProfile();
  const [email, setEmail] = useState("");

  return (
    <AuthShell goal={profile.offer ? profile.offer.slice(0, 80) : ""} name={profile.name}>
      <form className={`${s.form} fade-up`} onSubmit={(e) => { e.preventDefault(); router.push("/app"); }}>
        <div>
          <span className="label-mono">Welcome back</span>
          <h1 className={s.title} style={{ marginTop: 12 }}>Back to the <em>cockpit.</em></h1>
        </div>
        <label className="field">
          <span className="label">Work email</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" autoFocus autoComplete="email" />
        </label>
        <button className="btn btn-signal btn-lg" type="submit">Continue <ArrowRight size={16} /></button>
        <p className="muted" style={{ fontSize: 12, margin: 0 }}>Accounts are in preview — your workspace is saved in this browser.</p>
        <div className={s.or}>New here</div>
        <Link href="/signup" className="btn btn-ghost btn-lg">Start free</Link>
      </form>
    </AuthShell>
  );
}
