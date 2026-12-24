"use client";

import { Select } from "@/components/ui/Select";
import { RefreshCw, ListFilter, ChevronRight, Check } from "lucide-react";
import { Overview, companyCount } from "@/components/app/Overview";

import { WatchButton } from "@/components/Walkthrough";
import { Stamp } from "@/components/post/Post";
import { Glide } from "@/components/ui/Glide";
import { GoalMark } from "@/components/app/GoalMark";
import { HomeActivity } from "@/components/app/HomeActivity";
import { AutopilotBrief } from "@/components/app/AutopilotBrief";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, timeAgo, useSourced } from "@/components/app/ui";
import { Blank, Lead, Notice, Panel, Row, Section, Sheet, sheet } from "@/components/app/Sheet";
import { refreshAccount, useAccount, useHomeShape } from "@/components/app/useAccount";
import { useJourney, type JourneyStep } from "@/components/app/useJourney";
import { Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";

import { workspaceFetch } from "@/lib/sampleClient";
import { SETUP_PROMISE, dueWord, overdue } from "@/lib/setup";
import type { Campaign, Reply } from "@/lib/types";
import h from "@/components/app/home.module.css";

const PER_PAGE = 4;
const STOP_COPY: Record<string, string> = { out_of_emails: "Paused: out of emails" };

function CampaignRow({ c, onChange }: { c: Campaign; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const live = c.status === "active" || c.status === "launching" || c.status === "review";
  async function act(action: "pause" | "resume") {
    setBusy(true);
    try {
      const r = await workspaceFetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
      const j = await r.json().catch(() => ({}));

      if (!r.ok) { toast({ title: j.error ?? "Couldn't change the campaign.", tone: "danger" }); return; }
      if (j.requested) { toast({ title: `Our team will ${action} it and confirm on the campaign page.`, tone: "ok" }); return; }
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
        <GoalMark goal={c.goal} off={!live} />
        <span className={sheet.rowText}>
          <b>{c.name}</b>
          <small>{c.stopReason ? (STOP_COPY[c.stopReason] ?? "Paused") : STATUS_WORD[c.status] ?? "Draft"}{c.status === "queued" || c.status === "setup" ? ` · Starts ${dueWord(c.intake?.dueAt)}` : c.metricsUnavailable ? " · Metrics unavailable" : ` · ${c.contacted.toLocaleString()} sent · ${c.replies.toLocaleString()} ${c.replies === 1 ? "reply" : "replies"}`}</small>
        </span>
      </Link>
      {c.stopReason === "out_of_emails"
        ? <Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>
        : c.status === "review" && !c.autopilot
        ? <Link className="btn btn-ask btn-xs" href={`/app/campaigns/${c.id}`}>Review</Link>
        : !live && c.status !== "paused"
        ? <Link className="btn btn-ghost btn-xs" href={`/app/campaigns/${c.id}`}>Details</Link>
        : <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => act(live ? "pause" : "resume")} aria-label={`${live ? "Pause" : "Resume"} ${c.name}`}>
            <Icon name={live ? "pause" : "play"} size="sm" />{live ? "Pause" : "Resume"}
          </button>}
    </li>
  );
}

const STATUS_WORD: Record<Campaign["status"], string> = { queued: "Warming up", setup: "Warming up", active: "Running", launching: "Starting", review: "In review", paused: "Paused", draft: "Draft", stopped: "Stopped", failed: "Needs attention" };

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

function Journey({ steps, pending }: { steps: JourneyStep[]; pending: boolean }) {
  const done = steps.filter(step => step.done).length;
  const current = pending ? -1 : steps.findIndex(step => !step.done);
  return (
    <section aria-label="Getting started" aria-busy={pending} className={h.setup}>
      <header>
        <h2>Getting started</h2>
        {!pending && <small>{done} of {steps.length}</small>}
        <progress aria-label="Setup progress" value={pending ? undefined : done} max={steps.length} />
      </header>
      <ol>
        {steps.map((step, i) => (
          <li key={step.key}>
            <Link href={step.href} aria-current={i === current ? "step" : undefined}>
              <span data-done={step.done}>
                {step.done ? <><Check size={14} aria-hidden /><span className="sr-only">Complete</span></> : step.n}
              </span>
              <div><strong>{step.title}</strong><small>{step.we}</small></div>
              <ChevronRight size={15} aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CampaignList({ list, reload }: { list: Campaign[]; reload: () => void }) {
  const [status, setStatus] = useState("");
  const counts = new Map<string, number>();
  for (const item of list) counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  const active = counts.has(status) ? status : "";
  const filtered = active ? list.filter(c => c.status === active) : list;
  return <>
    <div className={h.filters}>
      <span aria-live="polite">{Math.min(filtered.length, 6)} of {filtered.length} shown</span>
      {counts.size > 1 && <Select label="Filter campaigns by status" value={active} onChange={setStatus} icon={<ListFilter size={14} aria-hidden />}
        options={[["", `All statuses (${list.length})`], ...(Object.keys(STATUS_WORD) as Campaign["status"][]).filter(s => counts.has(s))
          .map((s): [string, string] => [s, `${STATUS_WORD[s]} (${counts.get(s)})`])]} />}
    </div>
    <Glide as="ul" className={sheet.rows}>{filtered.slice(0, 6).map(c => <CampaignRow key={c.id} c={c} onChange={reload} />)}</Glide>
  </>;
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

  const inSetup = campaigns.demo ? [] : list.filter((c) => c.status === "queued" || c.status === "setup");

  const journey = useJourney();
  const steps = journey.steps;
  const allDone = steps.every((t) => t.done);

  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [project?.id]);
  const checking = !loaded || campaigns.loading;
  const missing = campaigns.error || list.some((c) => c.metricsUnavailable);
  const show = (n: number) => checking ? null : missing ? undefined : n.toLocaleString();
  const tasks: { icon: Parameters<typeof Icon>[0]["name"]; campaign?: Campaign; person?: Reply; title: string; note: string; href: string }[] = [];
  if (account.signedIn && account.balance <= 0 && list.length)
    tasks.push({ icon: "billing", title: "Add emails", note: "No emails left in your account", href: "/app/billing#emails" });
  for (const c of reviews) tasks.push({ icon: "people", campaign: c, title: "Review campaign", note: c.name, href: `/app/campaigns/${c.id}` });
  for (const c of failed) tasks.push({ icon: "alert", title: c.status === "failed" ? "Check campaign" : "Review draft", note: c.name, href: `/app/campaigns/${c.id}` });
  if (locked && !account.paid) tasks.push({ icon: "lock", title: "Unlock replies", note: `${locked} waiting in your inbox`, href: "/app/billing" });
  for (const r of unanswered) tasks.push({ icon: "reply", person: r, title: r.name, note: r.subject || r.campaignName, href: `/app/inbox?id=${encodeURIComponent(r.id)}` });
  const lastPage = Math.max(0, Math.ceil(tasks.length / PER_PAGE) - 1);
  const currentPage = Math.min(page, lastPage);
  const offset = currentPage * PER_PAGE;
  const automatic = running.filter(c => c.autopilot).length;
  const metrics = [
    { label: "Active campaigns", tone: "amber", value: checking ? null : campaigns.error ? undefined : running.length, hint: checking || campaigns.error ? undefined : `${automatic} on Autopilot`, icon: "campaign", href: "/app/campaigns" },
    { label: "Emails sent", value: show(totals.sent), hint: list.length && list.every(c => c.peopleFound != null) && !missing ? `${list.reduce((n,c) => n + (c.peopleFound ?? 0), 0).toLocaleString()} matches found` : "View analytics", icon: "send", href: "/app/analytics" },
    { label: "Replies", value: show(totals.replies), hint: totals.sent && !missing ? `${(100 * totals.replies / totals.sent).toFixed(1)}% reply rate` : "View inbox", icon: "reply", tone: "violet", href: "/app/inbox" },
    { label: "Interested", value: show(totals.hot), hint: "See who", tone: "green", icon: "leads", href: "/app/leads" },
  ] as const;
  const shape = useHomeShape();
  const expectWork = shape !== "new";
  const hasWork = (checking && expectWork) || list.length > 0 || recent.length > 0 || campaigns.error || replies.error;


  const demo = checking ? shape === "sample" : campaigns.demo || replies.demo;

  const fresh = checking ? !expectWork : !list.length && !campaigns.error;

  const onboarding = !(journey.ready ? allDone : expectWork) && <Journey steps={steps} pending={journey.pending} />;
  return (
    <Sheet
      width="wide"
      title="Autopilot"
      sub={checking && !fresh ? "\u00a0" : fresh ? (account.ready.sending ? "Start with a website or a brief. Review the audience and first email before sending." : `Drop in your website. We find who to email, write to them and start ${SETUP_PROMISE}.`) : automatic ? `${automatic} ${automatic === 1 ? "campaign is" : "campaigns are"} running on Autopilot.`
        : project ? project.name : "Review campaign activity and respond to leads."}
      actions={<>
        <WatchButton className="btn btn-ghost btn-sm"><Icon name="play" size="sm" />How it works</WatchButton>
      </>}>

      <DemoBanner show={demo} />
      {launched && (
        <Notice tone="ok" icon="success" onClose={() => setLaunched("")}>
          {launched === "review" ? "We’re finding people. You check them before anything sends." : `We’ve got your campaign. Our AI agents are warming up. It starts ${SETUP_PROMISE}.`}
        </Notice>
      )}
      {loaded && inSetup.length > 0 && <Notice icon="info" action={<Link className="btn btn-ghost btn-xs" href={`/app/campaigns/${inSetup[0].id}`}>See status</Link>}>
        <b>{inSetup.length === 1 ? `“${inSetup[0].name}” is warming up.` : `${inSetup.length} campaigns are warming up.`}</b> {inSetup.some((c) => overdue(c.intake?.dueAt)) ? "It’s taking longer than usual. We’re on it." : `It starts ${dueWord(inSetup[0].intake?.dueAt)}.`}
      </Notice>}

      <div className={h.workspace}>
        <AutopilotBrief key={project?.id} owner={account.email} project={project?.id ?? ""} ready={loaded} canSearch={account.ready.sending} />
        {!hasWork && onboarding ? onboarding : <section className={h.queue} aria-label="Review queue">
          <header><h2>Review queue</h2>
            {!checking && !replies.loading && !campaigns.error && !replies.error && <span data-none={!tasks.length || undefined}>{tasks.length}</span>}
            <div className={h.pager}>
              {lastPage > 0 && <>
                <span aria-live="polite">{currentPage + 1} / {lastPage + 1}</span>
                <button type="button" disabled={!currentPage} aria-label="Previous review items" onClick={() => setPage(currentPage - 1)}><Icon name="arrow-left" size="xs" /></button>
                <button type="button" disabled={currentPage === lastPage} aria-label="Next review items" onClick={() => setPage(currentPage + 1)}><Icon name="arrow-right" size="xs" /></button>
              </>}
              <button type="button" className={h.refresh} aria-label="Refresh this list" title="Refresh this list" disabled={checking || replies.loading} onClick={() => { setPage(0); campaigns.reload(); replies.reload(); }}><RefreshCw size={14} aria-hidden className={checking || replies.loading ? "spin" : undefined} /></button>
            </div>
          </header>
          {checking || replies.loading ? <div className={h.pad}><Skeleton h={36} /><Skeleton h={36} /></div> : <>
            {(campaigns.error || replies.error) && <p role="alert" className={h.pad}>Some items couldn’t load. Refresh to try again.</p>}
            {tasks.length ? <ul aria-label="Items to review">{tasks.slice(offset, offset + PER_PAGE).map((task) => (
              <li key={task.href}><Link href={task.href}>
                {task.person ? <Person name={task.person.name} company={workDomain(task.person.email)} size={36} />
                  : task.campaign ? <GoalMark goal={task.campaign.goal} />
                  : <span className={h.taskIcon}><Icon name={task.icon} size="sm" /></span>}
                <span><b>{task.title}</b><small>{task.note}</small></span>
                <Icon name="chevron-right" size="xs" />
              </Link></li>
            ))}</ul> : !campaigns.error && !replies.error &&
              <div className={h.clear}>
                <Stamp name="mailboxes" className={h.clearDoor} /><b>All caught up</b>
                <small>New replies and campaign approvals will appear here.</small>
              </div>}
          </>}
          <Link className={h.alerts} href="/app/integrations?connect=slack">
            <Icon name="integrations" size="sm" /> Get replies in Slack <Icon name="arrow-right" size="xs" />
          </Link>
        </section>}
      </div>

      {hasWork && <Section title="Outreach overview"
        note={checking || replies.loading || replies.error || campaigns.error ? undefined : `${companyCount(conversations).toLocaleString()} ${companyCount(conversations) === 1 ? "company" : "companies"} in recent replies`}
        more={{ href: "/app/pipeline", label: "Open pipeline" }}>
        <div className={h.results}>
          <Overview label="Outreach overview" items={metrics} />
          <HomeActivity inProject={!!project} />
        </div>
      </Section>}
      {missing && <Notice tone="warn">Some totals are missing. Refresh to try again.</Notice>}

      {hasWork ? (
        <div className={sheet.cols}>
          <Section title="Campaigns" note={project ? `in ${project.name}` : undefined} more={{ href: "/app/campaigns", label: "All campaigns" }}>
            <Panel>
              {campaigns.loading ? (
                <div className={h.pad}><Skeleton h={40} /><Skeleton h={40} /></div>
              ) : campaigns.error ? (
                <p className={h.pad}>{campaigns.error}</p>
              ) : list.length ? (
                <CampaignList key={project?.id} list={list} reload={campaigns.reload} />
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
                <Blank icon="inbox" title="No replies yet">The first one lands here.</Blank>
              )}
            </Panel>
          </Section>
        </div>
      ) : null}
      {hasWork && onboarding}
    </Sheet>
  );
}

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
