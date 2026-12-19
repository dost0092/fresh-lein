"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/ui/kit";
import type { Person, Sourced } from "@/lib/types";
import s from "./review.module.css";

type Review = { people: Person[]; emails: { to: string; subject: string; body: string }[] };

/**
 * The approval gate for a campaign in review: the leads it found and the first emails
 * exactly as they'll go out. Nothing sends until Approve.
 */
export function ReviewPanel({ id, automatic = false, onApproved }: { id: string; automatic?: boolean; onApproved: (demo: boolean) => void }) {
  const [data, setData] = useState<Review | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, retry] = useState(0);
  const [mail, setMail] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setError(""); setMail(0);
    fetch(`/api/campaigns/${id}`, { signal: controller.signal }).then(async (r) => {
      const j = (await r.json()) as Sourced<Review> & { error?: string };
      if (!r.ok) throw new Error(j.error ?? "Couldn't load the lead list.");
      if (!controller.signal.aborted) setData(j.data);
    }).catch((e) => { if (!controller.signal.aborted) setError((e as Error).message); });
    return () => controller.abort();
  }, [id, attempt]);

  async function approve() {
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/campaigns/${id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "approve" }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Couldn't approve.");
      onApproved(Boolean(j.demo));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  const e = data?.emails[mail];
  return (
    <section className={s.panel} aria-labelledby="review-title">
      <header className={s.head}>
        <div>
          <span className={s.eyebrow}>{automatic ? "Autopilot enabled" : "Manual approval"}</span>
          <h2 id="review-title">{automatic ? "Autopilot can approve these matches" : "Review your audience"}</h2>
          <p>{automatic ? "Sending can start automatically. Turn off Autopilot to review new matches yourself." : "Check the people and first emails before you approve sending."}</p>
        </div>
        <button className={s.run} onClick={approve} disabled={busy || !data?.people.length}>
          {busy ? <Icon name="loader" size="sm" className="spin" /> : <Icon name="play" size="sm" />}Approve & start sending
        </button>
      </header>

      {error && <p className="field-error" role="alert" style={{ padding: "0 20px" }}>{error}</p>}

      {!!error && !data ? <button className="btn btn-ghost btn-sm" onClick={() => retry(n => n + 1)}>Try again</button> : <div className={s.grid}>
        <div className={s.people}>
          <span className="label-mono">{data ? `${data.people.length} best matches` : "Loading leads"}</span>
          {data && !data.people.length && <p className={s.mailEmpty}>No people to review yet. <button className="btn btn-ghost btn-xs" onClick={() => { setData(null); retry(n => n + 1); }}>Check again</button></p>}
          <ul>
            {!data && Array.from({ length: 5 }, (_, i) => <li key={i} className={s.skel} />)}
            {data?.people.slice(0, 12).map((p, i) => (
              <li key={`${p.name}-${i}`}>
                <Avatar name={p.name} size={28} />
                <div><b>{p.name}</b><span>{[p.title, p.company, p.location].filter(Boolean).join(" · ")}</span></div>
              </li>
            ))}
          </ul>
        </div>
        <div className={s.mail}>
          <div className={s.mailTabs} role="group" aria-label="First email previews">
            <span className="label-mono">First email</span>
            {data?.emails.map((m, i) => (
              <button key={i} aria-pressed={i === mail} className={s.mailTab} onClick={() => setMail(i)}>{m.to.split(",")[0] || `Lead ${i + 1}`}</button>
            ))}
          </div>
          {e ? (
            <article className={s.mailBody}>
              <div className={s.subject}>{e.subject}</div>
              <p>{e.body}</p>
            </article>
          ) : (
            <p className={s.mailEmpty}>{data ? "No previews available yet. Refresh the page to check again." : "Loading previews…"}</p>
          )}
        </div>
      </div>}
    </section>
  );
}
