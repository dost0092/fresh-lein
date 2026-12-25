"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { CAMPAIGN_POST, GOAL_POST, Postmark, Stamp } from "@/components/post/Post";
import { Skeleton } from "@/components/ui/kit";
import type { Analytics, Campaign, Person, Reply } from "@/lib/types";
import { timeAgo, useSourced } from "./ui";
import s from "./counter.module.css";

/** One thing on the counter: an answer someone sent, or a campaign that can’t go out without you. */
export type Letter = { id: string; goal?: Campaign["goal"]; reply?: Reply; campaign?: Campaign };

const look = (l: Letter) => (l.goal ? CAMPAIGN_POST[l.goal] : undefined) ?? GOAL_POST.customers;
const first = (name: string) => name.split(" ")[0];
const who = (l: Letter) => l.campaign ? l.campaign.name : l.reply!.locked ? "Locked reply" : l.reply!.name;
const where = (l: Letter) => l.campaign ? "To approve" : l.reply!.locked ? "Open to read" : l.reply!.company ?? l.reply!.campaignName;
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" }).toUpperCase();
const hour = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "");

function Answer({ l }: { l: Letter }) {
  const r = l.reply!;
  const waits = r.needsReply && !["unsubscribe", "not_now"].includes(r.sentiment);
  const open = `/app/inbox?id=${encodeURIComponent(r.id)}`;
  return <>
    <header>
      <div>
        <h2>{r.locked ? "A locked reply" : `From ${r.name}`}</h2>
        <p>{r.locked ? r.campaignName : [r.title, r.company].filter(Boolean).join(", ") || r.campaignName}. {timeAgo(r.receivedAt) === "now" ? "Just now" : `${timeAgo(r.receivedAt)} ago`}.</p>
      </div>
      <div className={s.corner}><Stamp name={look(l).stamp} /><Postmark top={day(r.receivedAt)} bottom={hour(r.receivedAt)} className={s.mark} /></div>
    </header>
    <div className={s.words}>{r.locked ? r.teaser || "Someone wrote back. Unlock it to read what they said." : r.body || r.snippet || "This email has no text."}</div>
    <footer>
      {r.locked ? <Link className="btn btn-primary btn-lg" href="/app/billing">Unlock replies</Link>
        : waits ? <Link className="btn btn-ask btn-lg" href={open}>Answer {first(r.name)}</Link>
        : <Link className="btn btn-primary btn-lg" href={open}>Open the conversation</Link>}
      {waits && !r.locked && <span>A draft is written for you when you open it.</span>}
    </footer>
  </>;
}

function Approval({ l }: { l: Letter }) {
  const c = l.campaign!;
  const { data, loading, error } = useSourced<{ people: Person[]; emails: { to: string; subject: string; body: string }[] }>(`/api/campaigns/${c.id}`, { sample: false });
  const mail = data?.emails?.[0];
  return <>
    <header>
      <div>
        <h2>{mail ? `To ${mail.to}` : c.name}</h2>
        <p>{mail ? `The first email of ${c.name}.` : "Waiting for your approval."}{c.peopleFound ? ` ${c.peopleFound.toLocaleString()} people found.` : ""}</p>
      </div>
      <div className={s.corner}><Stamp name={look(l).stamp} /></div>
    </header>
    {loading ? <div className={s.wait}><Skeleton w="70%" h={14} /><Skeleton w="94%" h={14} /><Skeleton w="58%" h={14} /></div>
      : <div className={s.words}>{mail ? <><b>{mail.subject}</b>{"\n"}{mail.body}</> : error ? "The preview couldn’t load. Open the campaign to try again." : "The emails are still being written. Open the campaign to see who we found."}</div>}
    <footer>
      <Link className="btn btn-ask btn-lg" href={`/app/campaigns/${c.id}`}>Read and approve</Link>
      <span>Nothing goes out until you do.</span>
    </footer>
  </>;
}

/** The letter in front of you, and the pile behind it. Pick an envelope to bring it forward. */
export function Counter({ letters, title, more }: { letters: Letter[]; title: string; more: { href: string; label: string } }) {
  const [picked, setPicked] = useState("");
  const now = letters.find((l) => l.id === picked) ?? letters[0];
  if (!now) return null;
  const pile = letters.filter((l) => l !== now);
  const shown = pile.slice(0, 6);
  return (
    <div className={s.counter}>
      <article key={now.id} className={s.letter} aria-live="polite">{now.campaign ? <Approval l={now} /> : <Answer l={now} />}</article>
      {pile.length > 0 && <section aria-label={title} className={s.pile}>
        <h3>{title}<Link href={more.href}>{pile.length > shown.length ? `${more.label} (${letters.length})` : more.label}<Icon name="arrow-right" size="xs" /></Link></h3>
        <ul>{shown.map((l) => (
          <li key={l.id}><button type="button" className={s.envelope} style={{ background: look(l).paper }} onClick={() => setPicked(l.id)}>
            <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0l50 34 50-34" vectorEffect="non-scaling-stroke" /></svg>
            <b>{who(l)}</b><small>{where(l)}</small>
          </button></li>
        ))}</ul>
      </section>}
    </div>
  );
}

// The FreshLien plane, as one flat shape.
const PLANE = "M1 41 165 1 69 96 35 67 29 95 23 63Z";

/** Today’s sending as a sheet of stamps: one is torn off for every email that goes. */
export function StampSheet({ campaigns }: { campaigns: Campaign[] }) {
  const { data } = useSourced<Analytics>("/api/analytics");
  const running = campaigns.filter((c) => c.status === "active" && c.dailyPace);
  const pace = running.reduce((n, c) => n + (c.dailyPace ?? 0), 0);
  const today = new Date().toISOString().slice(0, 10);
  const gone = data ? data.daily.find((d) => d.date === today)?.sent ?? 0 : undefined;
  // A big sheet is hard to read: past 60, one stamp stands for several emails.
  const each = Math.max(1, Math.ceil(pace / 60));
  const total = Math.ceil(pace / each);
  const used = Math.min(total, Math.ceil((gone ?? 0) / each));
  return (
    <section className={s.stamps} aria-labelledby="stamps-title">
      <h2 id="stamps-title">Today’s stamps</h2>
      <p>{!pace ? "Nothing is sending today. Approve or resume a campaign and its stamps appear here."
        : <>Up to {pace.toLocaleString()} emails can go out today.{gone === undefined ? "" : gone ? ` ${gone.toLocaleString()} ${gone === 1 ? "has" : "have"} gone.` : " None have gone yet."}{each > 1 ? ` One stamp is ${each} emails.` : ""}</>}</p>
      {pace > 0 && <div className={s.sheet} aria-hidden="true">{Array.from({ length: total }, (_, i) => (
        <span key={i} data-used={i < used || undefined}><svg viewBox="0 0 40 48"><path className={s.plane} d={PLANE} transform="translate(6 16) scale(.17)" />{i < used && <path className={s.cancel} d="M-4 14q6-6 12 0t12 0 12 0 12 0M-4 24q6-6 12 0t12 0 12 0 12 0M-4 34q6-6 12 0t12 0 12 0 12 0" />}</svg></span>
      ))}</div>}
      {running.length > 0 && <ul>{running.slice(0, 4).map((c) => (
        <li key={c.id}><Link href={`/app/campaigns/${c.id}`}>{c.name}</Link><span>{c.dailyPace} a day</span></li>
      ))}</ul>}
    </section>
  );
}
