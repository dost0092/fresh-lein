"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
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

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setGoal(q.get("prompt") ?? "");
    setPlan(q.get("plan") ?? "");
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    save({ ...profile, name: name.trim(), email: email.trim() });
    const next = new URLSearchParams();
    if (goal) next.set("prompt", goal);
    if (plan) next.set("plan", plan);
    router.push(`/app/welcome${next.toString() ? `?${next}` : ""}`);
  }

  return (
    <AuthShell goal={goal} name={name}>
      <form className={`${s.form} fade-up`} onSubmit={submit}>
        <div>
          <span className="label-mono">Your first campaign is free</span>
          <h1 className={s.title} style={{ marginTop: 12 }}>Let’s get you <em>replies.</em></h1>
        </div>
        <label className="field">
          <span className="label">Your name</span>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jane Doe" autoFocus autoComplete="name" />
        </label>
        <label className="field">
          <span className="label">Work email</span>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="jane@company.com" autoComplete="email" />
        </label>
        <label className="field">
          <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
          <input className="input" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Seed investors for my fintech…" />
        </label>
        <button className="btn btn-signal btn-lg" type="submit">Create my workspace <ArrowRight size={16} /></button>
        <p className="muted" style={{ fontSize: 13, margin: 0 }}>
          Already flying with us? <Link href="/login" style={{ color: "var(--fg)", fontWeight: 500 }}>Log in</Link>
        </p>
      </form>
    </AuthShell>
  );
}
