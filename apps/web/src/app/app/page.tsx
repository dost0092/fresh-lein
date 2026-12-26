"use client";

import { Select } from "@/components/ui/Select";
import { RefreshCw, ListFilter, ChevronRight, Check } from "lucide-react";
import { DoorLetter, Pile, StampSheet, type Letter } from "@/components/app/Counter";
import { DoorRow, type House } from "@/components/app/DoorRow";

import { WatchButton } from "@/components/Walkthrough";
import { Glide } from "@/components/ui/Glide";
import { GoalMark } from "@/components/app/GoalMark";
import { HomeActivity } from "@/components/app/HomeActivity";
import { Engine } from "@/components/app/Engine";
import { AutopilotBrief } from "@/components/app/AutopilotBrief";
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { DemoBanner, useSourced } from "@/components/app/ui";
import { Blank, Notice, Panel, Section, Sheet, sheet, WaitingRows } from "@/components/app/Sheet";
import { refreshAccount, useAccount, useHomeShape } from "@/components/app/useAccount";
import { useJourney, type JourneyStep } from "@/components/app/useJourney";
import { Skeleton, useToast } from "@/components/ui/kit";
import { kindOf, stageNames, stageOf, type Kind } from "@/lib/stages";

import { workspaceFetch } from "@/lib/sampleClient";
import { SETUP_PROMISE, dueWord, overdue } from "@/lib/setup";
import type { Campaign, Reply } from "@/lib/types";
import type { DoorName } from "@/lib/doorArt";
import h from "@/components/app/home.module.css";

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

type Place = "approve" | "answer" | "interested" | "call" | "demo" | "won";
const PLACES: [Place, string, DoorName][] = [["approve", "To approve", "pink"], ["answer", "Needs reply", "navy"], ["interested", "Interested, no call yet", "signal"], ["call", "Call booked", "lagoon"], ["demo", "Demo", "teal"], ["won", "Won", "ruby"]];
/** What an empty room says. */
const EMPTY: Record<Place, [string, string]> = {
  approve: ["Nothing to approve", "New campaigns wait here until you’ve read the emails and said yes."],
  answer: ["Every reply is answered", "The next person who writes back lands here."],
  interested: ["Nobody here yet", "People who want to hear more are sorted into this one."],
  call: ["No calls booked yet", "Move someone here from the inbox once a call is on the calendar."],
  demo: ["Nobody here yet", "Demos, viewings and due diligence go here."],
  won: ["Nothing won yet", "It will feel good when this one fills up."],
};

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
  const unanswered = conversations.filter((r) => !r.locked && r.needsReply && !["unsubscribe", "not_now"].includes(r.sentiment));
  const sent = list.reduce((n, c) => n + c.contacted, 0);
  const locked = conversations.filter((r) => r.locked).length;
  const running = list.filter((c) => c.status === "active" || c.status === "launching" || (c.status === "review" && c.autopilot));
  const reviews = list.filter((c) => c.status === "review" && !c.autopilot);
  const failed = list.filter((c) => c.status === "failed" || c.status === "draft");

  const inSetup = campaigns.demo ? [] : list.filter((c) => c.status === "queued" || c.status === "setup");

  const journey = useJourney();
  const steps = journey.steps;
  const allDone = steps.every((t) => t.done);

  const checking = !loaded || campaigns.loading;
  const missing = campaigns.error || list.some((c) => c.metricsUnavailable);

  // The frame: what waits for you first, then where every other letter has got to.
  const goalOf = (id: string) => list.find((c) => c.id === id)?.goal;
  const asLetters = (rs: Reply[]): Letter[] => rs.map((r) => ({ id: r.id, reply: r, goal: goalOf(r.campaignId) }));
  const at = (stage: string) => conversations.filter((r) => stageOf(r) === stage);
  const piles: Record<Place, Letter[]> = {
    approve: reviews.map((c) => ({ id: c.id, campaign: c, goal: c.goal })),
    answer: asLetters(unanswered),
    interested: asLetters(at("interested")), call: asLetters(at("call")), demo: asLetters(at("diligence")), won: asLetters(at("won")),
  };
  const reading = checking || (replies.loading && !replies.data);
  const count = (place: Place) => reading ? null : place === "approve" ? (campaigns.error ? undefined : reviews.length) : replies.error ? undefined : piles[place].length;
  const kinds: Kind[] = [...new Set(conversations.map((r) => kindOf(goalOf(r.campaignId), project?.vertical)))];
  if (!kinds.length) kinds.push(kindOf(project?.goal, project?.vertical));
  const houses: House<Place>[] = PLACES.map(([id, label, door]) => ({ id, door, label: id === "demo" ? stageNames("diligence", kinds) : id === "won" ? stageNames("won", kinds) : label, n: count(id), waiting: id === "approve" || id === "answer" ? count(id) ?? 0 : 0 }));
  const [chosen, setChosen] = useState<Place>();
  const [picked, setPicked] = useState("");
  useEffect(() => { setChosen(undefined); setPicked(""); }, [project?.id]);
  const place = chosen ?? (reviews.length ? "approve" : unanswered.length ? "answer" : at("interested").length ? "interested" : at("call").length ? "call" : "approve");
  const letters = piles[place];
  const now = letters.find((l) => l.id === picked) ?? letters[0];
  const broken = place === "approve" ? campaigns.error : replies.error;
  const needs = [reviews.length && `${reviews.length} ${reviews.length === 1 ? "campaign" : "campaigns"} to approve`, unanswered.length && `${unanswered.length} ${unanswered.length === 1 ? "reply" : "replies"} to answer`].filter(Boolean).join(" and ");
  const shape = useHomeShape();
  const expectWork = shape !== "new";
  const hasWork = (checking && expectWork) || list.length > 0 || conversations.length > 0 || campaigns.error || replies.error;


  const demo = checking ? shape === "sample" : campaigns.demo || replies.demo;

  const fresh = checking ? !expectWork : !list.length && !campaigns.error;

  const onboarding = !(journey.ready ? allDone : expectWork) && <Journey steps={steps} pending={journey.pending} />;
  return (
    <Sheet
      width="wide"
      title={fresh ? "Start your first campaign" : <span className={h.headline}>{reading ? "Today" : campaigns.error || replies.error ? "Today" : needs ? `${needs}.` : "Nothing needs you right now."}</span>}
      sub={fresh ? (account.ready.sending ? "Give us a website or a brief. You check the audience and the first email before anything sends." : `Drop in your website. We find who to email, write to them and start ${SETUP_PROMISE}.`)
        : reading ? "\u00a0" : <>
          {!missing && <><Link className="link" href="/app/campaigns">{sent.toLocaleString()} {sent === 1 ? "email" : "emails"} sent</Link>, </>}
          <Link className="link" href="/app/inbox">{replies.error ? "Open inbox" : `${conversations.length.toLocaleString()} ${conversations.length === 1 ? "reply" : "replies"}`}</Link>
        </>}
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

      {account.signedIn && account.balance <= 0 && list.length > 0 && <Notice tone="warn" icon="billing" action={<Link className="btn btn-ghost btn-xs" href="/app/billing#emails">Add emails</Link>}>
        <b>You’re out of emails.</b> Campaigns wait until you add more.
      </Notice>}
      {failed.length > 0 && <Notice tone="warn" icon="alert" action={<Link className="btn btn-ghost btn-xs" href={failed.length === 1 ? `/app/campaigns/${failed[0].id}` : "/app/campaigns"}>Take a look</Link>}>
        <b>{failed.length === 1 ? `“${failed[0].name}” isn’t running.` : `${failed.length} campaigns aren’t running.`}</b> {failed[0].status === "draft" && failed.length === 1 ? "It’s still a draft." : "Something needs a check."}
      </Notice>}
      {locked > 0 && !account.paid && <Notice icon="lock" action={<Link className="btn btn-ghost btn-xs" href="/app/billing">Unlock</Link>}>
        <b>{locked} {locked === 1 ? "reply is" : "replies are"} locked.</b> A paid plan opens every reply.
      </Notice>}

      {hasWork && <>
        <DoorRow label="Where your letters are" houses={houses} value={place} onPick={(id) => { setChosen(id); setPicked(""); }}>
          {reading ? <div className={h.room}><Skeleton w="46%" h={24} /><Skeleton w="90%" h={13} /><Skeleton w="82%" h={13} /><Skeleton w="60%" h={13} /></div>
            : broken ? <div className={h.room}><b>This couldn’t load</b><button type="button" className="btn btn-ghost btn-sm" onClick={() => { campaigns.reload(); replies.reload(); }}>Try again</button></div>
            : now ? <DoorLetter letter={now} />
            : <div className={h.room}><b>{EMPTY[place][0]}</b><p>{EMPTY[place][1]}</p></div>}
        </DoorRow>
        <div className={h.desk}>
          <div className={h.front}>
            {!reading && !broken && <Pile letters={letters} now={now?.id} title={place === "approve" ? "Also waiting for you" : "Next in the pile"} onPick={setPicked}
              more={place === "approve" ? { href: "/app/campaigns", label: "All campaigns" } : place === "answer" ? { href: "/app/inbox", label: "Open inbox" } : { href: "/app/pipeline", label: "Open pipeline" }} />}
            <Section title="What’s going out" more={{ href: "/app/campaigns", label: "All campaigns" }}><Panel>
              {checking ? <WaitingRows label="Loading campaigns" />
                : campaigns.error ? <Notice tone="warn" action={<button type="button" className="btn btn-ghost btn-xs" onClick={campaigns.reload}>Try again</button>}>Campaigns couldn’t load.</Notice>
                : list.length ? <CampaignList key={project?.id} list={list} reload={campaigns.reload} />
                : <Blank icon="campaign" title="No campaigns in this project" actions={<Link href="/app/new" className="btn btn-outline btn-sm">New campaign</Link>} />}
            </Panel></Section>
          </div>
          {!checking && !campaigns.error && <StampSheet campaigns={campaigns.data ?? []} />}
        </div>
      </>}

      <div className={fresh ? h.workspace : h.write}>
        <AutopilotBrief key={project?.id} owner={account.email} project={project?.id ?? ""} ready={loaded} canSearch={account.ready.sending} />
        {fresh && onboarding}
      </div>
      {fresh && !checking && <Engine />}

      {hasWork && <Section title="What went out and what came back" more={{ href: "/app/analytics", label: "Analytics" }}>
        <HomeActivity inProject={!!project} />
      </Section>}
      {missing && <Notice tone="warn">Some totals are missing. Refresh to try again.</Notice>}
      {hasWork && onboarding}
    </Sheet>
  );
}

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
