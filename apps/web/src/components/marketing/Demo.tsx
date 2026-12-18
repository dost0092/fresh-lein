"use client";

import { demoSite } from "./DemoSite";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { prefillBooking, sendDemoRequest, type DemoRequest } from "@/lib/booking";
import { BLOCKED_MESSAGE, closeSiteNow, isBlockedEmail } from "@/lib/blocked";
import { EMAIL_RE } from "@/lib/validate";
import s from "./demo.module.css";

const INTERESTS = ["Autopilot outreach", "MCP & API", "Data Room", "Deck builder", "Something else"];

/** "Book a demo": the only way into FreshLien for someone without an account. */
export function Demo() {
  const [f, setF] = useState<DemoRequest>({ firstName: "", lastName: "", email: "", company: "", website: "", interests: [], note: "" });
  const [trap, setTrap] = useState("");
  const [tried, setTried] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  useEffect(() => {
    // Arriving from a solution page or the old sign-up link: what they said they need.
    const note = new URLSearchParams(window.location.search).get("note");
    const website = demoSite();
    if (note || website) setF(x => ({ ...x, website: x.website || website, note: note?.slice(0, 1500) || x.note }));
  }, []);

  const set = <K extends keyof DemoRequest>(k: K, v: DemoRequest[K]) => setF((x) => ({ ...x, [k]: v }));
  const toggle = (i: string) => set("interests", f.interests.includes(i) ? f.interests.filter((x) => x !== i) : [...f.interests, i]);
  const blocked = isBlockedEmail(f.email);
  const missing = { firstName: !f.firstName.trim(), email: !EMAIL_RE.test(f.email.trim()) || blocked, website: !f.website.trim() };
  const bad = (k: keyof typeof missing) => tried && missing[k];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (blocked) { setState("sending"); await closeSiteNow(f.email, "demo"); return; }
    if (Object.values(missing).some(Boolean) || state === "sending") return;
    // A filled hidden field means a bot: act as if it went through.
    if (trap) { setState("sent"); return; }
    setState("sending");
    const clean = { ...f, firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(), company: f.company.trim(), website: f.website.trim(), note: f.note.trim() };
    setState((await sendDemoRequest(clean)) ? "sent" : "failed");
  }

  const pickTime = () => prefillBooking({
    name: `${f.firstName} ${f.lastName}`.trim(),
    email: f.email.trim(),
    company: f.company.trim(),
    note: [f.interests.length ? `Interested in: ${f.interests.join(", ")}.` : "", f.note.trim()].filter(Boolean).join(" "),
  });

  if (state === "sent") {
    return (
      <div className={`${s.card} ${s.done}`} role="status">
        <span className={s.doneIcon}><Icon name="check" size="md" /></span>
        <h2>Thanks, {f.firstName.trim() || "we’ve got it"}.</h2>
        <p>We’ll write to <b>{f.email.trim() || "you"}</b> within a day to set up your account. Want to pick a time now instead of waiting?</p>
        <Link href="#schedule" onClick={pickTime} className="btn btn-primary">Pick a time for the call <ArrowIcon size={11} /></Link>
      </div>
    );
  }

  return (
    <form className={s.card} onSubmit={submit} noValidate>
      <div className={s.row}>
        <label className="field">
          <span className="label">First name</span>
          <input className="input" autoComplete="given-name" value={f.firstName} onChange={(e) => set("firstName", e.target.value)} aria-invalid={bad("firstName") || undefined} />
          {bad("firstName") && <span className="field-error"><Icon name="alert" size="sm" />Add your first name.</span>}
        </label>
        <label className="field">
          <span className="label">Last name</span>
          <input className="input" autoComplete="family-name" value={f.lastName} onChange={(e) => set("lastName", e.target.value)} />
        </label>
      </div>
      <label className="field">
        <span className="label">Work email</span>
        <input className="input" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="you@company.com" aria-invalid={bad("email") || undefined} />
        {bad("email") && <span className="field-error"><Icon name="alert" size="sm" />{blocked ? BLOCKED_MESSAGE : "Enter a full email address, like you@company.com."}</span>}
      </label>
      <div className={s.row}>
        <label className="field">
          <span className="label">Company website</span>
          <input className="input" inputMode="url" autoComplete="url" value={f.website} onChange={(e) => set("website", e.target.value)} placeholder="company.com" aria-invalid={bad("website") || undefined} />
          {bad("website") && <span className="field-error"><Icon name="alert" size="sm" />Add your website, or a LinkedIn page.</span>}
        </label>
        <label className="field">
          <span className="label">Company <span className="muted">(optional)</span></span>
          <input className="input" autoComplete="organization" value={f.company} onChange={(e) => set("company", e.target.value)} />
        </label>
      </div>
      <fieldset className={s.chips}>
        <legend className="label">What do you want to use?</legend>
        {INTERESTS.map((i) => (
          <button key={i} type="button" aria-pressed={f.interests.includes(i)} onClick={() => toggle(i)}>
            {f.interests.includes(i) && <Icon name="check" size="xs" />}{i}
          </button>
        ))}
      </fieldset>
      <label className="field">
        <span className="label">Who do you need to reach? <span className="muted">(optional)</span></span>
        <textarea className="textarea" rows={3} value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="Practice managers in Texas for our scheduling app…" />
      </label>
      <input className={s.trap} tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} name="company_fax" />
      {state === "failed" && (
        <p className="field-error" role="alert" style={{ margin: 0 }}>
          <Icon name="alert" size="sm" />That didn’t go through. Email <a className="link" href={`mailto:hello@freshlien.com?subject=${encodeURIComponent("Demo request")}`}>hello@freshlien.com</a> or pick a time below.
        </p>
      )}
      <button className="btn btn-signal btn-lg" type="submit" disabled={state === "sending"}>
        {state === "sending" ? <><Icon name="loader" size="md" className="spin" /> Sending…</> : <>Request a demo <ArrowIcon size={11} /></>}
      </button>
      <p className={s.alt}>Rather talk now? <Link href="#schedule" onClick={pickTime} className="link">Pick a time for a 30-minute call</Link></p>
    </form>
  );
}
