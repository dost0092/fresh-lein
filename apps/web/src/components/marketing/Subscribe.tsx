"use client";

import { useState } from "react";
import s from "./marketing.module.css";

export function Subscribe() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ kind: "idle" | "busy" | "ok" | "err"; msg?: string }>({ kind: "idle" });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState({ kind: "busy" });
    try {
      const res = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const out = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(out.error ?? "Couldn't subscribe.");
      setState({ kind: "ok", msg: "You're on the list." });
      setEmail("");
    } catch (err) {
      setState({ kind: "err", msg: (err as Error).message });
    }
  }

  return (
    <form className={s.subscribe} onSubmit={submit}>
      <label htmlFor="footer-email" className={s.subscribeLabel}>Product news, once a month</label>
      <div className={s.subscribeRow}>
        <input id="footer-email" type="email" required placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <button type="submit" className="btn btn-primary btn-sm" disabled={state.kind === "busy"}>Subscribe</button>
      </div>
      {state.msg && <p className={s.subscribeMsg} data-kind={state.kind} role="status">{state.msg}</p>}
    </form>
  );
}
