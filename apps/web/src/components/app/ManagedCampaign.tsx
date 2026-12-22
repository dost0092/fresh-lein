"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { Overview } from "@/components/app/Overview";
import { Field, Notice, Panel, Section, Sheet, sheet } from "@/components/app/Sheet";
import { StatusBadge, pct } from "@/components/app/ui";
import { refreshJourney } from "@/components/app/useJourney";
import { useToast } from "@/components/ui/kit";
import { SETUP_PROMISE, dueWord, overdue } from "@/lib/setup";
import { workspaceFetch } from "@/lib/sampleClient";
import type { Campaign } from "@/lib/types";
import s from "./managed.module.css";

const ASKED = { pause: "You asked us to pause this campaign. We’ll confirm here once it’s paused.", resume: "You asked us to resume this campaign. We’ll confirm here once it’s running.", stop: "You asked us to stop this campaign. We’ll confirm here once it’s stopped." };

/** A campaign our team sets up and runs: where it stands, and everything the client approved. */
export function ManagedCampaign({ c, reload }: { c: Campaign; reload: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState("");
  const [sure, setSure] = useState(false);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.get("sent")) return;
    setSent(true);
    url.searchParams.delete("sent");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const i = c.intake ?? {}, p = c.proposal;
  const waiting = c.status === "queued" || c.status === "setup";
  const running = c.status === "active" || c.status === "launching" || c.status === "review";
  const late = waiting && overdue(i.dueAt);
  const at = waiting ? c.status === "queued" ? 0 : 1 : 2;

  async function act(action: "pause" | "resume" | "stop" | "archive") {
    if ((action === "archive" || action === "stop") && !sure) { setSure(true); window.setTimeout(() => setSure(false), 4000); return; }
    setBusy(action); setSure(false);
    try {
      const r = await workspaceFetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? "Couldn’t update the campaign.");
      refreshJourney();
      if (action === "archive") { toast({ tone: "ok", title: "Campaign withdrawn" }); router.push("/app/campaigns"); return; }
      toast({ tone: "ok", title: "Request sent to our team" });
      reload();
    } catch (e) {
      toast({ tone: "danger", title: "Couldn’t update the campaign", body: (e as Error).message });
    } finally { setBusy(""); }
  }

  const steps = [
    { t: "Sent to our team", d: i.submittedAt ? new Date(i.submittedAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "Received" },
    { t: "Setting it up", d: "Finding people, checking emails, preparing mailboxes" },
    { t: "Live", d: "Emails go out at your daily pace" },
  ];
  const text = (v?: string) => <span className={s.long}>{v?.trim() || "Not given"}</span>;

  return (
    <Sheet eyebrow={<Link href="/app/campaigns" className={s.back}><Icon name="arrow-left" size="xs" />Campaigns</Link>} title={c.name} sub={i.audience || p?.audienceSummary}
      actions={<>
        <StatusBadge status={c.status} automatic={c.autopilot} />
        {waiting ? <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act("archive")}><Icon name="x" size="sm" />{sure ? "Click again to withdraw" : "Withdraw"}</button> : <>
          {(running || c.status === "paused") && !i.ask && <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => act(c.status === "paused" ? "resume" : "pause")}>
            <Icon name={c.status === "paused" ? "play" : "pause"} size="sm" />{c.status === "paused" ? "Ask to resume" : "Ask to pause"}</button>}
          {(running || c.status === "paused") && i.ask !== "stop" && <button type="button" className="btn btn-quiet btn-sm" disabled={!!busy} onClick={() => act("stop")}>{sure ? "Click again to stop" : "Stop"}</button>}
        </>}
      </>}>
      {sent && <Notice tone="ok" icon="success" onClose={() => setSent(false)}><b>Your campaign is with our team.</b> We set it up {SETUP_PROMISE}. Check back here any time to see where it stands.</Notice>}
      {i.ask && ASKED[i.ask] && <Notice icon="info">{ASKED[i.ask]}</Notice>}
      {i.note && <Notice icon="note"><b>From our team:</b> {i.note}</Notice>}
      {c.stopReason === "out_of_emails" && <Notice tone="warn" icon="billing" action={<Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>}>Paused because your emails ran out.</Notice>}
      {c.status === "failed" && <Notice tone="warn" icon="alert">We hit a problem with this campaign. Write to <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a> and we’ll sort it out.</Notice>}

      {waiting && <Section title={late ? "Taking a little longer than planned" : `Ready by ${dueWord(i.dueAt)}`}>
        <Panel>
          <ol className={s.track}>
            {steps.map((x, n) => <li key={x.t} data-state={n < at || (n === 0) ? "done" : n === Math.max(1, at) ? "now" : "later"}>
              <span className={s.mark}>{n === 0 ? <Icon name="check" size="xs" /> : n + 1}</span><b>{x.t}</b><small>{x.d}</small>
            </li>)}
          </ol>
          <p className={s.foot}>{late ? <>We’re still working on it. Questions? Write to <a className="link" href="mailto:hello@freshlien.com">hello@freshlien.com</a>.</> : "Nothing has been sent to anyone yet. You can close this page, the status here updates as we go."}</p>
        </Panel>
      </Section>}

      {!waiting && <Section title="Results" note="Updated by our team">
        <Overview label="Campaign results" items={[
          { label: "People found", icon: "people", value: c.peopleFound?.toLocaleString() ?? "—", hint: "Matching your audience" },
          { label: "Emails sent", icon: "send", value: c.contacted.toLocaleString(), hint: c.dailyPace ? `Up to ${c.dailyPace} a day` : "All time" },
          { label: "Replies", icon: "reply", tone: "violet", value: c.replies.toLocaleString(), hint: c.contacted ? `${pct(c.replies, c.contacted)} reply rate` : "None yet" },
          { label: "Interested", icon: "leads", tone: "green", value: c.interested.toLocaleString(), hint: "People who want to talk" },
        ]} />
      </Section>}

      <Section title="Brief">
        <Panel>
          <Field label="Audience">{text(i.audience || p?.audienceSummary)}</Field>
          {i.problem && <Field label="Problem">{text(i.problem)}</Field>}
          <Field label="Offer">{text(i.offer || p?.offer)}</Field>
          <Field label="Market">{text(i.market || p?.locations?.join(", "))}</Field>
          {i.website && <Field label="Website">{text(i.website)}</Field>}
          <Field label="Signed by">{text(i.sender)}</Field>
        </Panel>
      </Section>

      <Section title="Emails" note="Adapted for each person">
        <Panel>
          {p?.sampleFirstEmail ? <div className={s.mail}><b>{p.sampleFirstEmail.subject}</b><p>{p.sampleFirstEmail.body}</p></div> : <p className={s.foot}>Our team writes the first email from your brief.</p>}
          {p?.emailPlan?.map((e, n) => <div key={n} className={s.follow}><b>Day {e.day}</b><p>{e.angle}</p></div>)}
        </Panel>
      </Section>

      <Section title="Sending">
        <Panel>
          <Field label="Emails a day" help="A few at a time, in working hours."><span className={sheet.value}>{c.dailyPace ?? "—"}</span></Field>
          <Field label="Autopilot" help={c.autopilot ? "Once it’s set up we send and follow up without asking again." : "We check the list of people with you before the first email."}><span className={sheet.value}>{c.autopilot ? "On" : "Off"}</span></Field>
        </Panel>
      </Section>
    </Sheet>
  );
}
