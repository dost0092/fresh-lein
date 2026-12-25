"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { CAMPAIGN_POST, Postmark, Stamp } from "@/components/post/Post";
import { Avatar } from "@/components/ui/kit";
import { FOLLOW_UP_DAYS } from "@/lib/messages";
import { workspaceFetch } from "@/lib/sampleClient";
import type { Goal, Person, Sourced } from "@/lib/types";
import { Round } from "./Engine";
import s from "./review.module.css";

type Review = { people: Person[]; emails: { to: string; subject: string; body: string }[] };

/**
 * The approval gate for a campaign in review: the leads it found and the first emails
 * exactly as they'll go out. Nothing sends until Approve.
 */
export function ReviewPanel({ id, goal, automatic = false, onApproved }: { id: string; goal?: Goal; automatic?: boolean; onApproved: (demo: boolean) => void }) {
  const [data, setData] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const [mail, setMail] = useState(0);
  const [struck, setStruck] = useState<Date>();
  const leave = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(leave.current), []);

  useEffect(() => {
    const controller = new AbortController();
    setError(""); setMail(0);
    workspaceFetch(`/api/campaigns/${id}`, { signal: controller.signal }).then(async (r) => {
      const j = (await r.json()) as Sourced<Review> & { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Couldn't load the lead list.");
      if (!controller.signal.aborted) setData(j.data);
    }).catch((e) => { if (!controller.signal.aborted) setError((e as Error).message); });
    return () => controller.abort();
  }, [id, attempt]);

  async function approve() {
    setBusy(true); setError("");
    try {
      const r = await workspaceFetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "approve" }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Couldn't approve.");
      // Approved: the postmark comes down on the stamp, and then the letter leaves the counter.
      setStruck(new Date());
      leave.current = setTimeout(() => onApproved(Boolean(j.demo)), 1300);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  const e = data?.emails[mail];
  const look = (goal && CAMPAIGN_POST[goal]) ?? CAMPAIGN_POST.customers;
  return (
    <section className={s.panel} aria-labelledby="review-title">
      <div className={s.letter}>
        <header>
          <div>
            <h2 id="review-title">{automatic ? "Autopilot can approve this for you" : e ? `To ${e.to}` : "Your first email"}</h2>
            <p>{automatic ? "Sending can start by itself. Turn Autopilot off to check new people first." : "Exactly as it goes out. Read it, look over the people, then say go."}</p>
          </div>
          <div className={s.corner}><Stamp name={look.stamp} />{struck && <Postmark className={s.struck} top={struck.toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase()} bottom={struck.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "")} />}</div>
        </header>
        {(data?.emails.length ?? 0) > 1 && <div className={s.mailTabs} role="group" aria-label="First email previews">
          {data!.emails.map((m, i) => (
            <button key={i} aria-pressed={i === mail} className={s.mailTab} onClick={() => setMail(i)}>{m.to.split(",")[0] || `Lead ${i + 1}`}</button>
          ))}
        </div>}
        {e ? <div className={s.words}><b>{e.subject}</b>{"\n"}{e.body}</div>
          : !error && <p className={s.mailEmpty}>{data ? "The emails are still being written. Check again in a little while." : "Loading the first email…"}</p>}
        {error && <p className="field-error" role="alert">{error}</p>}
        <footer>
          {error && !data ? <button className="btn btn-ghost btn-lg" onClick={() => retry(n => n + 1)}>Try again</button>
            : <button className="btn btn-ask btn-lg" onClick={approve} disabled={busy || !data?.people.length}>
                {struck ? "Approved" : busy ? <><Icon name="loader" size="sm" className="spin" />Approving…</> : "Approve and start sending"}
              </button>}
          <span role="status">{struck ? "On its way. The first emails go out within the day." : "Nothing goes out until you approve."}</span>
        </footer>
      </div>
      <div className={s.people}>
        <h3>{data ? data.people.length ? `${data.people.length} best ${data.people.length === 1 ? "match" : "matches"}` : "No people to review yet" : "Loading people"}</h3>
        {data && !data.people.length && <button className="btn btn-ghost btn-sm" onClick={() => { setData(null); retry(n => n + 1); }}>Check again</button>}
        <ul>
          {!data && !error && Array.from({ length: 5 }, (_, i) => <li key={i} className={s.skel} />)}
          {data?.people.slice(0, 12).map((p, i) => (
            <li key={`${p.name}-${i}`}>
              <Avatar name={p.name} size={28} />
              <div><b>{p.name}</b><span>{[p.title, p.company, p.location].filter(Boolean).join(" · ")}</span></div>
            </li>
          ))}
        </ul>
      </div>
      <Round steps={[
        { title: "First email", text: "After you approve." },
        { title: `${FOLLOW_UP_DAYS} days quiet`, text: "One short follow-up.", wait: true },
        { title: `${FOLLOW_UP_DAYS} more days quiet`, text: "One last follow-up.", wait: true },
        { title: "They reply", text: "Emails to them stop. You answer.", end: true },
      ]} />
    </section>
  );
}
