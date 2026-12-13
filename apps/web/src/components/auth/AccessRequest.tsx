"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { prefillBooking, sendAccessRequest } from "@/lib/booking";
import s from "./auth.module.css";

/** What a signed-in account waiting for approval sees: book a call, or ask by email. */
export function AccessRequest({ email, name }: { email: string; name: string }) {
  const [note, setNote] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setState((await sendAccessRequest({ name, email, note: note.trim(), source: "Access page" })) ? "sent" : "failed");
  }

  return (
    <div className={`${s.form} fade-up`}>
      <div>
        <p className={s.eyebrow}>Invite-only</p>
        <h1 className={s.title}>You’re on <em>the list.</em></h1>
        <p className={s.sub}>
          FreshLien runs your outreach for you, so every account starts with a 30-minute call. We agree who you’ll
          reach, read the first emails together, then switch it on.
        </p>
      </div>
      <Link href="/book" onClick={() => prefillBooking({ name, email, note: note.trim() })} className="btn btn-signal btn-lg">Book your call <ArrowIcon size={11} /></Link>

      {state === "sent" ? (
        <p className="field-help" role="status" style={{ margin: 0 }}><Icon name="check" size="sm" />Sent. We’ll reply to {email} within a day.</p>
      ) : (
        <form onSubmit={ask} style={{ display: "grid", gap: 12 }}>
          <div className={s.or}>Rather write?</div>
          <label className="field">
            <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
            <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seed funds for my fintech, Dubai brokers…" />
          </label>
          <button className="btn btn-outline btn-lg" type="submit" disabled={state === "sending"}>
            {state === "sending" ? <><Icon name="loader" size="md" className="spin" /> Sending…</> : "Ask for access by email"}
          </button>
          {state === "failed" && (
            <p className="field-error" role="alert" style={{ margin: 0 }}>
              <Icon name="alert" size="sm" />That didn’t go through. Write to <a className="link" href={`mailto:hello@freshlien.com?subject=${encodeURIComponent("Access to FreshLien")}&body=${encodeURIComponent(`Hi, I'd like access for ${email}.`)}`}>hello@freshlien.com</a> instead.
            </p>
          )}
        </form>
      )}

      <form action="/auth/signout" method="post" className="muted" style={{ fontSize: 13, margin: 0 }}>
        Signed in as <b>{email}</b>. <button type="submit" className="link" style={{ background: "none", border: 0, padding: 0, font: "inherit", cursor: "pointer" }}>Sign out</button>
      </form>
    </div>
  );
}
