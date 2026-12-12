"use client";

import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { AutopilotBrief } from "@/components/app/AutopilotBrief";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { timeAgo, useSourced } from "@/components/app/ui";
import { Blank, Figures, Lead, Notice, Panel, Row, Section, Sheet, sheet } from "@/components/app/Sheet";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useJourney, type JourneyStep } from "@/components/app/useJourney";
import { Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import { FREE_EMAILS, PRICE_PER_EMAIL, usd } from "@/lib/plans";
import type { Campaign, Reply } from "@/lib/types";
import h from "@/components/app/home.module.css";

const STOP_COPY: Record<string, string> = { out_of_emails: "Paused: out of emails" };

function CampaignRow({ c, onChange }: { c: Campaign; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const live = c.status === "active" || c.status === "launching" || c.status === "review";
  async function act(action: "pause" | "resume") {
    setBusy(true);
    try {
      const r = await fetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const j = await r.json().catch(() => ({}));

      if (!r.ok) { toast({ title: j.error ?? "Couldn't change the campaign.", tone: "danger" }); return; }
      toast({ title: action === "pause" ? "Paused. Nothing more goes out." : "Running again.", tone: "ok" });
      onChange();
      refreshAccount();
    } catch {
      toast({ title: "Couldn’t update the campaign. Refresh and try again.", tone: "danger" });
    } finally { setBusy(false); }
  }
  return (
    <li className={h.campaign}>
      <Link href={`/app/campaigns/${c.id}`} className={h.campaignMain}>
        <Lead icon={c.autopilot ? "launch" : "campaign"} tone={live ? "signal" : undefined} />
        <span className={sheet.rowText}>
          <b>{c.name}</b>
          <small>{c.stopReason ? (STOP_COPY[c.stopReason] ?? "Paused") : STATUS_WORD[c.status] ?? "Draft"} · {c.contacted.toLocaleString()} sent · {c.replies.toLocaleString()} {c.replies === 1 ? "reply" : "replies"}{c.interested ? ` · ${c.interested} interested` : ""}</small>
        </span>
      </Link>
      {c.stopReason === "out_of_emails"
        ? <Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>
        : c.status === "review" && !c.autopilot
        ? <Link className="btn btn-signal btn-xs" href={`/app/campaigns/${c.id}`}>Review</Link>
        : <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => act(live ? "pause" : "resume")} aria-label={`${live ? "Pause" : "Resume"} ${c.name}`}>
            <Icon name={live ? "pause" : "play"} size="sm" />{live ? "Pause" : "Resume"}
          </button>}
    </li>
  );
}

const STATUS_WORD: Record<Campaign["status"], string> = { active: "Running", launching: "Starting", review: "In review", paused: "Paused", draft: "Draft", stopped: "Stopped", failed: "Needs attention" };

function ReplyRow({ r }: { r: Reply }) {
  return (
    <li>
      <Row href={`/app/inbox?id=${encodeURIComponent(r.id)}`}
        lead={r.locked ? <Lead icon="lock" tone="quiet" /> : <Person name={r.name} company={workDomain(r.email)} size={32} />}
        title={r.locked ? "Locked reply" : r.name}
        detail={r.locked ? r.teaser : r.snippet || "No text"}
        aside={<time>{timeAgo(r.receivedAt)}</time>} />
    </li>
  );
}

/** The path to a first reply, in the order it happens. Each row says what we do for you there. */
function Journey({ steps }: { steps: JourneyStep[] }) {
  const now = steps.findIndex((t) => !t.done);
  const done = steps.filter((t) => t.done).length;
  return (
    <Section title="Your path to the first reply" note={`${done} of ${steps.length} done`}>
      <Panel>
        <div className={h.progress} aria-hidden="true"><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
        <ol className={sheet.rows}>
          {steps.map((t, i) => {
            const state = t.done ? "done" : i === now ? "now" : "next";
            return (
              <li key={t.key} data-state={state} className={h.step}>
                <Row href={t.href}
                  lead={<span className={sheet.num} data-state={state}>{t.done ? <Icon name="check" size="xs" /> : t.n}</span>}
                  title={t.title} detail={t.we}
                  aside={t.done ? <span className={sheet.status} data-tone="ok"><i />Done</span>
                    : i === now ? <span className="btn btn-signal btn-xs">{t.cta}<Icon name="arrow-right" size="xs" /></span>
                    : <span className={h.later}>{t.cta}</span>} />
              </li>
            );
          })}
        </ol>
      </Panel>
    </Section>
  );
}

function Home() {
  const { account, loaded, project } = useAccount();
  const campaigns = useSourced<Campaign[]>("/api/campaigns");
  const replies = useSourced<Reply[]>("/api/inbox");
  const [launched, setLaunched] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    const mode = url.searchParams.get("launched");
    if (!mode) return;
    setLaunched(mode);
    url.searchParams.delete("launched");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const list = useMemo(() => {
    const all = campaigns.data ?? [];
    return project ? all.filter((c) => !c.projectId || c.projectId === project.id) : all;
  }, [campaigns.data, project]);
  const ids = new Set(list.map((c) => c.id));
  const conversations = (replies.data ?? []).filter((r) => ids.has(r.campaignId));
  const recent = conversations.slice(0, 6);
  const unanswered = conversations.filter((r) => !r.locked && r.needsReply && !["unsubscribe", "not_now"].includes(r.sentiment));
  const totals = list.reduce((a, c) => ({ sent: a.sent + c.contacted, replies: a.replies + c.replies, hot: a.hot + c.interested }), { sent: 0, replies: 0, hot: 0 });
  const locked = conversations.filter((r) => r.locked).length;
  const running = list.filter((c) => c.status === "active" || c.status === "launching" || (c.status === "review" && c.autopilot));
  const reviews = list.filter((c) => c.status === "review" && !c.autopilot);
  const failed = list.find((c) => c.status === "failed" || c.status === "draft");

  const journey = useJourney();
  const steps = journey.steps;
  const allDone = steps.every((t) => t.done);

  const next: { icon: Parameters<typeof Icon>[0]["name"]; text: string; href: string; cta: string } | null =
    loaded && account.signedIn && account.balance <= 0 && list.length ? { icon: "billing", text: "You're out of emails, so your campaigns are paused.", href: "/app/billing#emails", cta: "Add emails" }
    : reviews.length ? { icon: "campaign", text: `${reviews[0].name} is waiting for approval. Check the people and email previews.`, href: `/app/campaigns/${reviews[0].id}`, cta: "Review campaign" }
    : failed ? { icon: "alert", text: `${failed.name} needs attention before it can run.`, href: `/app/campaigns/${failed.id}`, cta: "Check campaign" }
    : locked > 0 && !account.paid ? { icon: "lock", text: `${locked} ${locked === 1 ? "reply is" : "replies are"} waiting. Any plan or email pack opens them all.`, href: "/app/billing", cta: "Open replies" }
    : unanswered.length ? { icon: "reply", text: `${unanswered.length} ${unanswered.length === 1 ? "conversation needs" : "conversations need"} a reply.`, href: `/app/inbox?id=${encodeURIComponent(unanswered[0].id)}`, cta: "Review reply" }
    : null;

  const state = !loaded || campaigns.loading ? "loading" : campaigns.error ? "error" : running.length ? "on"
    : reviews.length || failed ? "attention" : list.length ? "paused" : "ready";
  const stateWord = { on: "Running", paused: "Paused", ready: "Ready", loading: "Checking", attention: "Needs you", error: "Unavailable" }[state];
  const headline = {
    on: `${running.length} ${running.length === 1 ? "campaign is" : "campaigns are"} running.`,
    attention: "No campaigns are sending right now.",
    paused: "Outreach is paused.",
    error: "Campaign status unavailable.",
    ready: "Ready to plan your outreach.",
    loading: "Checking your campaigns…",
  }[state];
  const detail = state === "on" ? "Follow progress here and review replies in your inbox."
    : state === "attention" ? "Open the campaign to check the next step."
    : state === "paused" ? "Review your campaigns before resuming." : "Start with a brief or set up a campaign manually.";

  const hasWork = list.length > 0 || recent.length > 0 || campaigns.error || replies.error;

  return (
    <Sheet
      eyebrow={project ? project.name : "Your workspace"}
      title="Autopilot"
      sub="Describe who you need to reach. Autopilot finds matches, drafts emails and follows up after you approve."
      actions={<>
        <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />How it works</WatchButton>
        <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>
      </>}>

      <Panel>
        <AutopilotBrief key={project?.id} owner={account.email} project={project?.id ?? ""} ready={loaded && account.ready.sending} />
      </Panel>

      {(launched || (!account.ready.sending && loaded) || next) && (
        <div className={h.notices}>
          {launched && (
            <Notice tone="ok" icon="success" onClose={() => setLaunched("")}>
              {launched === "review" ? "Search requested. Review the people before sending." : launched === "queued" ? "Campaign saved. Waiting for the search to start." : "Autopilot started. Check Campaigns for progress."}
            </Notice>
          )}
          {!account.ready.sending && loaded && <Notice>Campaigns can&apos;t start just yet: we&apos;re finishing the sending setup. Everything else works.</Notice>}
          {next && <Notice icon={next.icon} tone="warn" action={<Link href={next.href} className="btn btn-outline btn-xs">{next.cta}<Icon name="arrow-right" size="xs" /></Link>}>{next.text}</Notice>}
        </div>
      )}

      <Section title="Campaign overview" note={<span className={sheet.status} data-tone={state === "on" ? "ok" : state === "paused" ? "warn" : "signal"}><i />{stateWord}</span>}>
        <Panel>
          {state === "error" ? <Notice tone="warn" action={<button className="btn btn-ghost btn-xs" onClick={campaigns.reload}>Retry</button>}>{campaigns.error}</Notice> :
          <div className={`${sheet.cardHead} ${h.pilot}`} data-state={state}>
            <span className={h.pilotMark} aria-hidden="true"><Icon name="launch" size="md" /></span>
            {state === "loading"
              ? <div><Skeleton h={18} w="55%" /><Skeleton h={13} w="80%" /></div>
              : <div><b>{headline}</b><small>{detail}</small></div>}
            <div className={h.pilotActions} hidden={state === "loading"}>
              <Link href="/app/pipeline" className="btn btn-ghost btn-sm">Pipeline</Link>
              {state === "ready" ? <Link href="/app/new" className="btn btn-primary btn-sm">Start autopilot<Icon name="arrow-right" size="sm" /></Link>
                : <Link href="/app/campaigns" className="btn btn-primary btn-sm">Campaigns<Icon name="arrow-right" size="sm" /></Link>}
            </div>
          </div>}
          <Figures items={[
            { label: "Emails left", value: loaded ? account.balance.toLocaleString() : "–", hint: account.plan === "free" ? `of ${FREE_EMAILS} free` : `${account.sentThisMonth.toLocaleString()} sent this month` },
            { label: "Sent", value: campaigns.error ? "–" : totals.sent.toLocaleString(), hint: project ? "in this project" : "all campaigns" },
            { label: "Replies", value: campaigns.error ? "–" : totals.replies.toLocaleString(), hint: totals.sent ? `${((totals.replies / totals.sent) * 100).toFixed(1)}% reply rate` : "none yet" },
            { label: "Interested", value: campaigns.error ? "–" : totals.hot.toLocaleString(), hint: totals.hot ? `${usd((totals.sent * PRICE_PER_EMAIL) / totals.hot)} each` : "want to talk" },
          ]} />
        </Panel>
      </Section>

      {!journey.ready ? <Skeleton h={360} r={12} /> : !allDone && <Journey steps={steps} />}

      {hasWork ? (
        <div className={sheet.cols}>
          <Section title="Campaigns" note={project ? `in ${project.name}` : undefined} more={{ href: "/app/campaigns", label: "All campaigns" }}>
            <Panel>
              {campaigns.loading ? (
                <div className={h.pad}><Skeleton h={40} /><Skeleton h={40} /></div>
              ) : campaigns.error ? (
                <p className={h.pad}>{campaigns.error}</p>
              ) : list.length ? (
                <ul className={sheet.rows}>{list.slice(0, 6).map((c) => <CampaignRow key={c.id} c={c} onChange={campaigns.reload} />)}</ul>
              ) : (
                <Blank icon="campaign" title="No campaigns in this project" actions={<Link href="/app/new" className="btn btn-outline btn-sm">New campaign</Link>} />
              )}
            </Panel>
          </Section>

          <Section title="Latest replies" more={{ href: "/app/inbox", label: "Inbox" }}>
            <Panel>
              {replies.loading ? (
                <div className={h.pad}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
              ) : replies.error ? <p className={h.pad}>{replies.error}</p> : recent.length ? (
                <ul className={sheet.rows}>{recent.map((r) => <ReplyRow key={r.id} r={r} />)}</ul>
              ) : (
                <Blank icon="inbox" title="No replies yet">Replies arrive a day or two after the first emails go out.</Blank>
              )}
            </Panel>
          </Section>
        </div>
      ) : loaded && !campaigns.loading ? (
        <Section title="What happens after you press start">
          <Panel>
            <ol className={sheet.rows}>
              {[
                { when: "Minute 1", icon: "research" as const, t: "It finds the people", d: "Matched on role, firm and market from 80M+ decision-makers, checked against your do-not-contact list." },
                { when: "Hour 1", icon: "pen" as const, t: "It writes to each one", d: "A short, specific email per person, in plain words, signed by you." },
                { when: "Day 1–5", icon: "followup" as const, t: "It sends and follows up", d: "A few at a time from warmed inboxes, then two polite follow-ups. A reply or opt-out stops it." },
                { when: "Day 2+", icon: "inbox" as const, t: "You get the replies", d: "Sorted by intent, calls first, with an answer already drafted." },
              ].map((x) => (
                <li key={x.t}><Row lead={<Lead icon={x.icon} />} title={x.t} detail={x.d} wrap aside={<span className={h.when}>{x.when}</span>} /></li>
              ))}
            </ol>
            <div className={sheet.cardFoot}><span>Nothing sends until you approve the plan. <WatchButton className={h.watchLink}>Watch it happen ({WALKTHROUGH.length})</WatchButton></span><Link href="/app/new">Start a campaign →</Link></div>
          </Panel>
        </Section>
      ) : null}
    </Sheet>
  );
}

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
