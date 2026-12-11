"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { StatusBadge, timeAgo, useSourced } from "@/components/app/ui";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useProfile } from "@/components/app/useProfile";
import { useJourney, type JourneyStep } from "@/components/app/useJourney";
import { Card, Empty, Skeleton, useToast } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import { FREE_EMAILS, PRICE_PER_EMAIL, usd } from "@/lib/plans";
import type { Campaign, Reply } from "@/lib/types";
import s from "@/components/app/home.module.css";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

const STOP_COPY: Record<string, string> = { out_of_emails: "Paused: out of emails" };

function CampaignRow({ c, onChange }: { c: Campaign; onChange: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const live = c.status === "active" || c.status === "launching" || c.status === "review";
  async function act(action: "pause" | "resume") {
    setBusy(true);
    const r = await fetch(`/api/campaigns/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { toast({ title: j.error ?? "Couldn't change the campaign.", tone: "danger" }); return; }
    toast({ title: action === "pause" ? "Paused. Nothing more goes out." : "Running again.", tone: "ok" });
    onChange();
    refreshAccount();
  }
  return (
    <li className={s.row}>
      <Link href={`/app/campaigns/${c.id}`} className={s.rowMain}>
        <span className={s.rowName}>{c.name}</span>
        <span className={s.rowMeta}>
          {c.stopReason ? <span className={s.stopped}>{STOP_COPY[c.stopReason] ?? "Paused"}</span> : <StatusBadge status={c.status} />}
          {c.autopilot && <span className={s.auto}><Icon name="launch" size="xs" />Autopilot</span>}
        </span>
      </Link>
      <span className={s.figure}><b className="figure">{c.contacted.toLocaleString()}</b>sent</span>
      <span className={s.figure}><b className="figure">{c.replies.toLocaleString()}</b>replies</span>
      <span className={s.figure}><b className="figure">{c.interested.toLocaleString()}</b>interested</span>
      {c.stopReason === "out_of_emails"
        ? <Link href="/app/billing#emails" className="btn btn-signal btn-xs">Add emails</Link>
        : <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => act(live ? "pause" : "resume")}>
            <Icon name={live ? "pause" : "play"} size="sm" />{live ? "Pause" : "Resume"}
          </button>}
    </li>
  );
}

function ReplyRow({ r }: { r: Reply }) {
  return (
    <li>
      <Link href={`/app/inbox?id=${encodeURIComponent(r.id)}`} className={s.reply}>
        {r.locked ? <span className={s.lockAvatar}><Icon name="lock" size="sm" /></span> : <Person name={r.name} company={workDomain(r.email)} size={32} />}
        <span className={s.replyText}>
          <span className={s.replyTop}><b>{r.locked ? "Locked reply" : r.name}</b><time>{timeAgo(r.receivedAt)}</time></span>
          <span className={s.replySnip}>{r.locked ? r.teaser : r.snippet || "No text"}</span>
        </span>
      </Link>
    </li>
  );
}

/** The path to a first reply, in the order it happens. Each step says what we do for you there. */
function Journey({ steps }: { steps: JourneyStep[] }) {
  const now = steps.findIndex((t) => !t.done);
  const done = steps.filter((t) => t.done).length;
  return (
    <section className={s.journey} aria-label="Your path to the first reply">
      <header className={s.journeyHead}>
        <div>
          <p className="ledger-label">Your path to the first reply</p>
          <h2>{done === steps.length ? "Everything is in place." : now <= 0 ? "Five steps. You do the first, we do the rest." : `Step ${now + 1} of ${steps.length}: ${steps[now].title.toLowerCase()}.`}</h2>
        </div>
        <span className={s.journeyCount}><b className="figure">{done}</b>/{steps.length}</span>
      </header>
      <ol className={s.steps}>
        {steps.map((t, i) => {
          const state = t.done ? "done" : i === now ? "now" : "next";
          return (
            <li key={t.key} data-state={state}>
              <Link href={t.href} className={s.step}>
                <span className={s.stepTop}>
                  <span className={s.stepNum}>{t.done ? <Icon name="check" size="xs" /> : t.n}</span>
                  <span className={s.rail} aria-hidden />
                </span>
                <b>{t.title}</b>
                <span className={s.stepWe}>{t.we}</span>
                <span className={s.stepCta}>{t.done ? "Done" : t.cta}{!t.done && <Icon name="arrow-right" size="xs" />}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Home() {
  const { account, loaded, project } = useAccount();
  const { profile } = useProfile();
  const campaigns = useSourced<Campaign[]>("/api/campaigns");
  const replies = useSourced<Reply[]>("/api/inbox");
  const [launched, setLaunched] = useState(false);

  useEffect(() => { setLaunched(new URLSearchParams(window.location.search).get("launched") === "1"); }, []);

  const list = useMemo(() => {
    const all = campaigns.data ?? [];
    return project ? all.filter((c) => !c.projectId || c.projectId === project.id) : all;
  }, [campaigns.data, project]);
  const ids = new Set(list.map((c) => c.id));
  const recent = (replies.data ?? []).filter((r) => ids.has(r.campaignId)).slice(0, 6);
  const totals = list.reduce((a, c) => ({ sent: a.sent + c.contacted, replies: a.replies + c.replies, hot: a.hot + c.interested }), { sent: 0, replies: 0, hot: 0 });
  const locked = recent.filter((r) => r.locked).length;
  const first = (profile.name || account.name || "").split(" ")[0];
  const running = list.filter((c) => c.status === "active" || c.status === "launching" || c.status === "review");

  const journey = useJourney();
  const steps = journey.steps;
  const allDone = steps.every((t) => t.done);

  const next: { icon: Parameters<typeof Icon>[0]["name"]; text: string; href: string; cta: string } | null =
    account.balance <= 0 && list.length ? { icon: "billing", text: "You're out of emails, so your campaigns are paused.", href: "/app/billing#emails", cta: "Add emails" }
    : locked > 0 && !account.paid ? { icon: "lock", text: `${locked} ${locked === 1 ? "reply is" : "replies are"} waiting. Any plan or email pack opens them all.`, href: "/app/billing", cta: "Open replies" }
    : recent.some((r) => !r.locked && r.needsReply) ? { icon: "reply", text: "Someone wants to talk. Answer while it's warm.", href: "/app/inbox", cta: "Open inbox" }
    : null;

  const state = !loaded || campaigns.loading ? "loading" : running.length ? "on" : list.length ? "paused" : "ready";
  const headline = state === "on" ? `Autopilot is running ${running.length === 1 ? "one campaign" : `${running.length} campaigns`}.`
    : state === "paused" ? "Autopilot is paused." : state === "ready" ? "Your autopilot is ready when you are." : "Checking your campaigns…";
  const detail = state === "on" ? "It finds people, writes to each one, follows up and sorts what comes back. You only answer the ones who want to talk."
    : state === "paused" ? "Nothing is going out. Resume a campaign below and it picks up where it left off."
    : state === "ready" ? "Tell it who you need to reach. It does the searching, writing, sending and follow-ups, and brings you the replies."
    : "";

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <p className={`ledger-label ${s.kicker}`}>{project ? project.name : "Your workspace"}</p>
          <h1 className={s.title}>{greeting()}{first ? `, ${first}` : ""}.</h1>
        </div>
        <Link href="/app/new" className="btn btn-signal btn-sm"><Icon name="plus" size="sm" />New campaign</Link>
      </header>

      {launched && (
        <div className={s.launched} role="status">
          <Icon name="success" size="md" />
          <span><b>Autopilot is on.</b> We&apos;re finding the right people now. First emails usually go out within a few hours, and replies land in your inbox.</span>
          <button className={s.close} onClick={() => setLaunched(false)} aria-label="Dismiss"><Icon name="x" size="sm" /></button>
        </div>
      )}

      {!account.ready.sending && loaded && (
        <div className={s.notice} role="note"><Icon name="info" size="sm" />Sending isn&apos;t connected on this server yet. Campaigns start once the sending key is set.</div>
      )}

      <section className={s.pilot} data-state={state} aria-label="Autopilot">
        <div className={s.pilotMain}>
          <p className={s.pilotState}><i aria-hidden />{state === "on" ? "Running" : state === "paused" ? "Paused" : state === "ready" ? "Ready" : "…"}</p>
          {state === "loading" ? <><Skeleton h={26} w="70%" /><Skeleton h={14} w="90%" /></> : <><h2>{headline}</h2><p className={s.pilotDetail}>{detail}</p></>}
          <div className={s.pilotActions} hidden={state === "loading"}>
            {state === "ready" ? <Link href="/app/new" className="btn btn-primary btn-sm"><Icon name="launch" size="sm" />Start autopilot</Link>
              : <Link href="/app/campaigns" className="btn btn-primary btn-sm">See campaigns<Icon name="arrow-right" size="sm" /></Link>}
            <Link href="/app/pipeline" className="btn btn-ghost btn-sm"><Icon name="kanban" size="sm" />Pipeline</Link>
          </div>
        </div>
        <dl className={s.pilotFigures}>
          <div><dt>Emails left</dt><dd className="figure">{loaded ? account.balance.toLocaleString() : "–"}</dd><small>{account.plan === "free" ? `of ${FREE_EMAILS} free` : `${account.sentThisMonth.toLocaleString()} sent this month`}</small></div>
          <div><dt>Sent</dt><dd className="figure">{totals.sent.toLocaleString()}</dd><small>{project ? "in this project" : "all campaigns"}</small></div>
          <div><dt>Replies</dt><dd className="figure">{totals.replies.toLocaleString()}</dd><small>{totals.sent ? `${((totals.replies / totals.sent) * 100).toFixed(1)}% reply rate` : "none yet"}</small></div>
          <div><dt>Interested</dt><dd className="figure">{totals.hot.toLocaleString()}</dd><small>{totals.hot ? `${usd((totals.sent * PRICE_PER_EMAIL) / totals.hot)} each` : "want to talk"}</small></div>
        </dl>
      </section>

      {next && (
        <div className={s.next}>
          <span className={s.nextIcon}><Icon name={next.icon} size="md" /></span>
          <p>{next.text}</p>
          <Link href={next.href} className="btn btn-outline btn-sm">{next.cta}<Icon name="arrow-right" size="sm" /></Link>
        </div>
      )}

      {!journey.ready ? <Skeleton h={214} r={14} /> : !allDone && <Journey steps={steps} />}

      {list.length > 0 || recent.length > 0 ? (
        <div className={s.grid}>
          <Card title="Campaigns" sub={project ? `In ${project.name}` : undefined} pad={false} actions={<Link href="/app/campaigns" className="btn btn-ghost btn-xs">All campaigns</Link>}>
            {campaigns.loading ? (
              <div className={s.pad}><Skeleton h={44} /><Skeleton h={44} /></div>
            ) : campaigns.error ? (
              <p className={s.pad}>{campaigns.error}</p>
            ) : (
              <ul className={s.rows}>{list.map((c) => <CampaignRow key={c.id} c={c} onChange={campaigns.reload} />)}</ul>
            )}
          </Card>

          <Card title="Latest replies" pad={false} actions={<Link href="/app/inbox" className="btn btn-ghost btn-xs">Inbox</Link>}>
            {replies.loading ? (
              <div className={s.pad}><Skeleton h={40} /><Skeleton h={40} /><Skeleton h={40} /></div>
            ) : recent.length ? (
              <ul className={s.replies}>{recent.map((r) => <ReplyRow key={r.id} r={r} />)}</ul>
            ) : (
              <Empty icon="inbox" title="No replies yet">Replies arrive a day or two after the first emails go out.</Empty>
            )}
          </Card>
        </div>
      ) : loaded && !campaigns.loading ? (
        <section className={s.how} aria-label="What your autopilot does">
          <header><p className="ledger-label">What happens after you press start</p></header>
          <ol>
            {[
              { when: "Minute 1", icon: "research" as const, t: "It finds the people", d: "Matched on role, firm and market from 80M+ decision-makers, checked against your do-not-contact list." },
              { when: "Hour 1", icon: "pen" as const, t: "It writes to each one", d: "A short, specific email per person, in plain words, signed by you. No templates blasted to a list." },
              { when: "Day 1–5", icon: "followup" as const, t: "It sends and follows up", d: "A few emails at a time from warmed inboxes, then two polite follow-ups. Replies and opt-outs stop it." },
              { when: "Day 2+", icon: "inbox" as const, t: "You get the replies", d: "Sorted by intent, people asking for a call first, with an answer already drafted for you." },
            ].map((x) => (
              <li key={x.t}><span className={s.howWhen}>{x.when}</span><span className={s.howIcon}><Icon name={x.icon} size="sm" /></span><b>{x.t}</b><span>{x.d}</span></li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
