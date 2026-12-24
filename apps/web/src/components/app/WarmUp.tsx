"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { CAMPAIGN_POST, Envelope } from "@/components/post/Post";
import { dueWord, overdue, untilWord } from "@/lib/setup";
import type { Campaign } from "@/lib/types";
import s from "./warmup.module.css";

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { day: "numeric", month: "short" });

/** From "sent" to "sending". A step is ticked only when the campaign's own status says so; the clock
 *  is an estimate, and past it we say it's taking longer. */
export function WarmUp({ c, reload }: { c: Campaign; reload: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => { setNow(Date.now()); if (!document.hidden) reload(); }, 45_000);
    return () => window.clearInterval(t);
  }, [reload]);

  const i = c.intake ?? {}, p = c.proposal;
  const late = overdue(i.dueAt);
  const at = c.status === "queued" ? 1 : c.status === "setup" ? 2 : 3;
  const got = i.submittedAt ?? c.createdAt;
  const steps = [
    { t: "Campaign received", d: got ? `${date(got)}, ${clock(got)}` : "We have it" },
    { t: "AI agents warming up", d: "Reading your brief and your first email" },
    { t: "Getting ready to send", d: "Lining up people, checking addresses, preparing mailboxes" },
    { t: "Emails go out", d: c.dailyPace ? `Up to ${c.dailyPace} a day, in their working hours` : "A few at a time, in their working hours" },
  ];
  const title = p?.audienceSummary ?? i.audience;

  return (
    <section className={s.warm} aria-label="Where your campaign stands">
      <Envelope look={CAMPAIGN_POST[c.goal ?? "customers"] ?? CAMPAIGN_POST.customers} to={title} where={i.market || p?.locations?.join(", ")} from={i.sender} company={i.website || undefined}
        mark={got ? { top: date(got), bottom: clock(got).replace(" ", "") } : undefined} />
      <div className={s.words}>
        <h2>We’ve got your campaign.</h2>
        <p role="status">{late ? <>This one is taking longer than usual. We’re on it, and you don’t need to do anything.</>
          : at === 1 ? <>Our AI agents are warming up. It starts in <b>{untilWord(i.dueAt, now)}</b>, {dueWord(i.dueAt, now)}.</>
          : at === 2 ? <>Our AI agents are setting it up now. It starts in <b>{untilWord(i.dueAt, now)}</b>.</>
          : <>It’s starting now. The first emails follow shortly.</>}</p>
        <ol>
          {steps.map((x, n) => {
            const state = n < at ? "done" : n === at ? "now" : "later";
            return <li key={x.t} data-state={state} aria-current={state === "now" ? "step" : undefined}>
              <span aria-hidden="true">{state === "done" ? <Icon name="check" size="xs" /> : state === "now" ? <Icon name="loader" size="xs" className="spin" /> : null}</span>
              <div><b>{x.t}</b><small>{x.d}</small></div>
            </li>;
          })}
        </ol>
        <p className={s.quiet}>{late ? <>Questions? Write to <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a>.</> : "You can close this page. Nothing has gone out yet, and this updates by itself."}</p>
      </div>
    </section>
  );
}
