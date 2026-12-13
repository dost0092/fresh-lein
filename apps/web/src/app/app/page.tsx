"use client";

import { Overview, companyCount } from "@/components/app/Overview";

import { WALKTHROUGH, WatchButton } from "@/components/Walkthrough";
import { AutopilotBrief } from "@/components/app/AutopilotBrief";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, timeAgo, useSourced } from "@/components/app/ui";
import { Blank, Lead, Notice, Panel, Row, Section, Sheet, sheet } from "@/components/app/Sheet";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useJourney, type JourneyStep } from "@/components/app/useJourney";
import { Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";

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
          <small>{c.stopReason ? (STOP_COPY[c.stopReason] ?? "Paused") : STATUS_WORD[c.status] ?? "Draft"}{c.metricsUnavailable ? " · Metrics unavailable" : ` · ${c.contacted.toLocaleString()} sent · ${c.replies.toLocaleString()} ${c.replies === 1 ? "reply" : "replies"}`}</small>
        </span>
      </Link>
      {c.stopReason === "out_of_emails"
        ? <Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>
        : c.status === "review" && !c.autopilot
        ? <Link className="btn btn-signal btn-xs" href={`/app/campaigns/${c.id}`}>Review</Link>
        : !live && c.status !== "paused"
        ? <Link className="btn btn-ghost btn-xs" href={`/app/campaigns/${c.id}`}>Details</Link>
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
  const failed = list.filter((c) => c.status === "failed" || c.status === "draft");

  const journey = useJourney();
  const steps = journey.steps;
  const allDone = steps.every((t) => t.done);

  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [project?.id]);
  const checking = !loaded || campaigns.loading;
  const missing = campaigns.error || list.some((c) => c.metricsUnavailable);
  const show = (n: number) => checking || missing ? "—" : n.toLocaleString();
  const tasks: { icon: Parameters<typeof Icon>[0]["name"]; title: string; note: string; href: string }[] = [];
  if (account.signedIn && account.balance <= 0 && list.length)
    tasks.push({ icon: "billing", title: "Add emails", note: "No emails left in your account", href: "/app/billing#emails" });
  for (const c of reviews) tasks.push({ icon: "people", title: "Review campaign", note: c.name, href: `/app/campaigns/${c.id}` });
  for (const c of failed) tasks.push({ icon: "alert", title: c.status === "failed" ? "Check campaign" : "Review draft", note: c.name, href: `/app/campaigns/${c.id}` });
  if (locked && !account.paid) tasks.push({ icon: "lock", title: "Unlock replies", note: `${locked} waiting in your inbox`, href: "/app/billing" });
  for (const r of unanswered) tasks.push({ icon: "reply", title: r.name, note: r.subject || r.campaignName, href: `/app/inbox?id=${encodeURIComponent(r.id)}` });
  const lastPage = Math.max(0, Math.ceil(tasks.length / 3) - 1);
  const currentPage = Math.min(page, lastPage);
  const offset = currentPage * 3;
  const automatic = running.filter(c => c.autopilot).length;
  const metrics = [
    { label: "Active campaigns", value: checking || campaigns.error ? "—" : running.length, hint: `${automatic} on Autopilot`, icon: "campaign", href: "/app/campaigns" },
    { label: "Emails sent", value: show(totals.sent), hint: list.length && list.every(c => c.peopleFound != null) && !missing ? `${list.reduce((n,c) => n + (c.peopleFound ?? 0), 0).toLocaleString()} matches found` : "View analytics", icon: "send", href: "/app/analytics" },
    { label: "Replies", value: show(totals.replies), hint: totals.sent && !missing ? `${(100 * totals.replies / totals.sent).toFixed(1)}% reply rate` : "View inbox", icon: "reply", tone: "violet", href: "/app/inbox" },
    { label: "Interested", value: show(totals.hot), hint: "View hot leads", tone: "green", icon: "leads", href: "/app/leads" },
  ] as const;
  const hasWork = list.length > 0 || recent.length > 0 || campaigns.error || replies.error;

  return (
    <Sheet
      width="wide"
      title="Autopilot"
      sub={automatic ? `Autopilot is running on ${automatic} ${automatic === 1 ? "campaign" : "campaigns"}. Check the queue for replies and approvals.`
        : project ? `Outreach for ${project.name}` : "Describe your audience. Review the plan before Autopilot starts."}
      actions={<>
        <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />How it works</WatchButton>
        <Link href="/app/new" className="btn btn-outline btn-sm"><Icon name="plus" size="sm" />New campaign</Link>
      </>}>

      <DemoBanner show={campaigns.demo || replies.demo} />
      {launched && (
        <Notice tone="ok" icon="success" onClose={() => setLaunched("")}>
          {launched === "review" ? "Search requested. Review the people before sending." : launched === "queued" ? "Campaign saved. Waiting for the search to start." : "Autopilot started. Check Campaigns for progress."}
        </Notice>
      )}
      {!account.ready.sending && loaded && <Notice>Sending setup is still in progress. You can prepare a brief while you wait.</Notice>}

      <div className={h.workspace}>
        <AutopilotBrief key={project?.id} owner={account.email} project={project?.id ?? ""} ready={loaded && account.ready.sending} />
        <section className={h.queue} aria-label="Review queue">
          <header><h2>Review queue</h2>
            {!checking && !replies.loading && !campaigns.error && !replies.error && <span>{tasks.length}</span>}
            <div className={h.pager}>
              {lastPage > 0 && <>
                <span aria-live="polite">{currentPage + 1} / {lastPage + 1}</span>
                <button type="button" disabled={!currentPage} aria-label="Previous review items" onClick={() => setPage(currentPage - 1)}><Icon name="arrow-left" size="xs" /></button>
                <button type="button" disabled={currentPage === lastPage} aria-label="Next review items" onClick={() => setPage(currentPage + 1)}><Icon name="arrow-right" size="xs" /></button>
              </>}
              <button type="button" disabled={checking || replies.loading} onClick={() => { setPage(0); campaigns.reload(); replies.reload(); }}>Refresh</button>
            </div>
          </header>
          {checking || replies.loading ? <div className={h.pad}><Skeleton h={36} /><Skeleton h={36} /></div> : <>
            {(campaigns.error || replies.error) && <p role="alert" className={h.pad}>Some items couldn’t load. Refresh to try again.</p>}
            {tasks.length ? <ul aria-label="Items to review">{tasks.slice(offset, offset + 3).map((task) => (
              <li key={task.href}><Link href={task.href}>
                <span className={h.taskIcon}><Icon name={task.icon} size="sm" /></span>
                <span><b>{task.title}</b><small>{task.note}</small></span>
                <Icon name="chevron-right" size="xs" />
              </Link></li>
            ))}</ul> : !campaigns.error && !replies.error &&
              <div className={h.clear}><Icon name="check" size="md" /><b>{list.length ? "Nothing waiting for review" : "Your first campaign starts here"}</b>
                <small>{list.length ? "Approvals and recent replies that need you will appear here." : "Describe your audience, then check the matches and messages before you launch."}</small>
              </div>}
          </>}
          <Link className={h.alerts} href="/app/integrations?connect=slack">
            <Icon name="integrations" size="sm" /> Slack reply alerts <Icon name="arrow-right" size="xs" />
          </Link>
        </section>
      </div>

      {hasWork && <Section title="Campaign performance"
        note={checking || replies.loading || replies.error || campaigns.error ? undefined : `${companyCount(conversations).toLocaleString()} companies in recent replies`}
        more={{ href: "/app/pipeline", label: "Open pipeline" }}>
        <Overview label="Campaign performance" items={metrics} />
      </Section>}
      {missing && <Notice tone="warn">Campaign totals are incomplete. Refresh the review queue to retry.</Notice>}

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
