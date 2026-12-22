"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Skeleton, Tag, type TagTone } from "@/components/ui/kit";
import { Person, workDomain } from "@/components/ui/Identity";
import type { CampaignStatus, Reply } from "@/lib/types";
import { fullDate, timeAgo } from "./ui";
import s from "./activity.module.css";

const TAG: Record<Reply["sentiment"], [TagTone, string]> = {
  interested: ["ok", "Interested"], question: ["warn", "Question"], not_now: ["neutral", "Not now"], unsubscribe: ["danger", "Unsubscribed"], other: ["neutral", "Reply"],
};

const EMPTY: Partial<Record<CampaignStatus, string>> = {
  launching: "Autopilot is finding people. Anyone who answers appears here.",
  review: "Approve the matches above. Anyone who answers appears here.",
  paused: "Nothing is going out while this is paused.",
};

/** The people who answered, beside the email they were sent and what they said. */
export function CampaignActivity({ replies, status, loading, error }: { replies: Reply[]; status: CampaignStatus; loading: boolean; error: string }) {
  const [picked, setPicked] = useState("");
  const mail = useRef<HTMLDivElement>(null);
  const pick = (id: string) => {
    setPicked(id);
    // Stacked on a phone, the email sits below the list: bring it into view.
    if (matchMedia("(max-width: 900px)").matches) requestAnimationFrame(() => mail.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };
  if (loading) return <Skeleton h={280} r={14} />;
  if (error) return <p className={s.empty} role="alert">Replies couldn’t load. {error}</p>;
  if (!replies.length) return <p className={s.empty}><b>No replies yet</b>{EMPTY[status] ?? "Anyone who answers appears here, next to the email they got."}</p>;
  const now = replies.find((r) => r.id === picked) ?? replies.find((r) => !r.locked) ?? replies[0];
  const sent = now.locked ? undefined : now.messages?.find((m) => m.direction === "sent");
  return (
    <div className={s.split}>
      <ul className={s.rows}>
        {replies.map((r) => {
          const [tone, label] = TAG[r.sentiment];
          return (
            <li key={r.id}>
              <button type="button" aria-pressed={r.id === now.id} onClick={() => pick(r.id)}>
                {r.locked ? <span className={s.lock}><Icon name="lock" size="xs" /></span> : <Person name={r.name} company={workDomain(r.email)} size={32} />}
                <span className={s.who}>
                  <b>{r.locked ? r.card?.who ?? "Locked reply" : r.name}</b>
                  <small>{r.locked ? r.card?.facts[0] ?? r.teaser : [r.title, r.company].filter(Boolean).join(" · ")}</small>
                </span>
                <Tag tone={tone}>{label}</Tag>
              </button>
            </li>
          );
        })}
      </ul>
      <div className={s.side} ref={mail}>
      <article className={s.mail} key={now.id}>
        {now.locked ? (
          <div className={s.lockedMail}><p>This reply opens with any plan or email pack.</p><Link className="btn btn-signal btn-sm" href="/app/billing#emails">Add emails</Link></div>
        ) : <>
          {sent && <>
            <p className={s.mailHead}><Icon name="send" size="xs" />Sent to <b>{now.name}</b><time dateTime={sent.at} title={fullDate(sent.at)}>{timeAgo(sent.at)} ago</time></p>
            {(sent.subject ?? now.subject) && <p className={s.subject}><span>Subject</span>{sent.subject ?? now.subject}</p>}
            <p className={s.body}>{sent.body.replaceAll("{sender}", "").trim()}</p>
          </>}
          <div className={s.answer}>
            <p className={s.mailHead}><Icon name="reply" size="xs" /><b>{now.name.split(" ")[0]}</b> answered<time dateTime={now.receivedAt} title={fullDate(now.receivedAt)}>{timeAgo(now.receivedAt)} ago</time></p>
            <p className={s.said}>{now.body}</p>
            <Link className="btn btn-signal btn-sm" href={`/app/inbox?id=${encodeURIComponent(now.id)}`}><Icon name="reply" size="sm" />{now.needsReply ? "Open and reply" : "Open conversation"}</Link>
          </div>
        </>}
      </article>
      </div>
    </div>
  );
}
