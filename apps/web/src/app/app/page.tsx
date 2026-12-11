"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { StatusBadge, timeAgo, useSourced } from "@/components/app/ui";
import { refreshAccount, useAccount } from "@/components/app/useAccount";
import { useProfile } from "@/components/app/useProfile";
import { Card, Empty, Skeleton, Stat, StatRow, useToast } from "@/components/ui/kit";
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

function Home() {
  const router = useRouter();
  const { account, loaded, project } = useAccount();
  const { profile } = useProfile();
  const campaigns = useSourced<Campaign[]>("/api/campaigns");
  const replies = useSourced<Reply[]>("/api/inbox");
  const [launched, setLaunched] = useState(false);

  useEffect(() => { setLaunched(new URLSearchParams(window.location.search).get("launched") === "1"); }, []);
  // First visit: straight to setting up the first campaign.
  useEffect(() => {
    if (loaded && account.signedIn && account.projects.length === 0) router.replace("/app/new");
  }, [loaded, account.signedIn, account.projects.length, router]);

  const list = useMemo(() => {
    const all = campaigns.data ?? [];
    const scoped = project ? all.filter((c) => !c.projectId || c.projectId === project.id) : all;
    return scoped;
  }, [campaigns.data, project]);
  const ids = new Set(list.map((c) => c.id));
  const recent = (replies.data ?? []).filter((r) => ids.has(r.campaignId)).slice(0, 6);
  const totals = list.reduce((a, c) => ({ sent: a.sent + c.contacted, replies: a.replies + c.replies, hot: a.hot + c.interested }), { sent: 0, replies: 0, hot: 0 });
  const locked = recent.filter((r) => r.locked).length;
  const first = (profile.name || account.name || "").split(" ")[0];

  const next: { icon: Parameters<typeof Icon>[0]["name"]; text: string; href: string; cta: string } | null =
    !list.length ? { icon: "launch", text: "Start your first campaign. It takes about a minute.", href: "/app/new", cta: "Start" }
    : account.balance <= 0 ? { icon: "billing", text: "You're out of emails, so your campaigns are paused.", href: "/app/billing#emails", cta: "Add emails" }
    : locked > 0 && !account.paid ? { icon: "lock", text: `${locked} ${locked === 1 ? "reply is" : "replies are"} waiting. Any plan or email pack opens them all.`, href: "/app/billing", cta: "Open replies" }
    : recent.some((r) => !r.locked && (r.sentiment === "interested" || r.sentiment === "question")) ? { icon: "reply", text: "Someone wants to talk. Answer while it's warm.", href: "/app/inbox", cta: "Open inbox" }
    : project?.vertical === "fundraising" ? { icon: "deal-room", text: "Investors ask for numbers. A Deal Room shows them verified ones.", href: "/app/room", cta: "Set up" }
    : null;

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

      <StatRow>
        <Stat label="Emails left" value={loaded ? account.balance.toLocaleString() : "…"} sub={account.plan === "free" ? `of ${FREE_EMAILS} free` : `${account.sentThisMonth.toLocaleString()} sent this month`} />
        <Stat label="Sent" value={totals.sent.toLocaleString()} sub={project ? "in this project" : "all campaigns"} />
        <Stat label="Replies" value={totals.replies.toLocaleString()} sub={totals.sent ? `${((totals.replies / totals.sent) * 100).toFixed(1)}% reply rate` : "Replies show here"} />
        <Stat label="Interested" value={totals.hot.toLocaleString()} sub={totals.hot ? `${usd((totals.sent * PRICE_PER_EMAIL) / totals.hot)} per interested person` : "want to talk"} />
      </StatRow>

      {next && (
        <div className={s.next}>
          <span className={s.nextIcon}><Icon name={next.icon} size="md" /></span>
          <p>{next.text}</p>
          <Link href={next.href} className="btn btn-outline btn-sm">{next.cta}<Icon name="arrow-right" size="sm" /></Link>
        </div>
      )}

      <div className={s.grid}>
        <Card title="Campaigns" sub={project ? `In ${project.name}` : undefined} pad={false} actions={<Link href="/app/campaigns" className="btn btn-ghost btn-xs">All campaigns</Link>}>
          {campaigns.loading ? (
            <div className={s.pad}><Skeleton h={44} /><Skeleton h={44} /></div>
          ) : campaigns.error ? (
            <p className={s.pad}>{campaigns.error}</p>
          ) : list.length ? (
            <ul className={s.rows}>{list.map((c) => <CampaignRow key={c.id} c={c} onChange={campaigns.reload} />)}</ul>
          ) : (
            <Empty icon="campaign" title="Nothing running yet" action={<Link href="/app/new" className="btn btn-signal btn-sm">Start a campaign</Link>}>
              Give us your website and pick who you want to reach. We do the rest.
            </Empty>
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

      <section className={s.how} aria-label="How autopilot works">
        {[
          { icon: "research" as const, t: "We find the people", d: "Matched on role, company and market from 80M+ decision-makers." },
          { icon: "pen" as const, t: "We write to each one", d: "Short, specific emails in plain words, signed by you." },
          { icon: "followup" as const, t: "We follow up", d: "Two polite follow-ups. Anyone who answers or opts out is left alone." },
          { icon: "inbox" as const, t: "You get the replies", d: "Sorted by intent, with a drafted answer ready to send." },
        ].map((x) => (
          <div key={x.t}><Icon name={x.icon} size="md" /><b>{x.t}</b><span>{x.d}</span></div>
        ))}
      </section>
    </div>
  );
}

export default function HomePage() {
  return <Suspense fallback={null}><Home /></Suspense>;
}
