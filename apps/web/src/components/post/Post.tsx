import type { OutreachGoal } from "@/lib/outreach";
import type { Goal } from "@/lib/types";
import s from "./post.module.css";

// A campaign is a letter. It has a stamp, an address and, once it's sent, a postmark.

export type StampName = "fundraising" | "property" | "office" | "shop" | "team" | "keys" | "mailboxes" | "bell" | "letterbox";
type Look = { stamp: StampName; paper: string };

/** Each kind of person has its own stamp and its own colour of envelope. Never yellow: that is the "yes" button. */
export const GOAL_POST: Record<OutreachGoal, Look> = {
  customers: { stamp: "shop", paper: "#a9cbe8" },
  b2b: { stamp: "team", paper: "#cbc0e6" },
  raise: { stamp: "fundraising", paper: "#b3d6bd" },
  partners: { stamp: "keys", paper: "#efa98a" },
  re_buyers: { stamp: "property", paper: "#c3d8dc" },
  re_partners: { stamp: "office", paper: "#eeb4bd" },
};
/** Before anyone is chosen: plain paper. */
export const BLANK_POST: Look = { stamp: "letterbox", paper: "#dde2e6" };
export const CAMPAIGN_POST: Record<Goal, Look> = {
  customers: GOAL_POST.customers, investors: GOAL_POST.raise, partners: GOAL_POST.partners, buyers: GOAL_POST.re_buyers, hiring: { stamp: "team", paper: "#cbc0e6" },
};

export function Stamp({ name, value, className = "" }: { name: StampName; value?: string; className?: string }) {
  return (
    <span className={`${s.stamp} ${className}`} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className={s.paper}><img src={`/photos/stamps/${name}.webp`} alt="" width={400} height={500} />{value && <b>{value}</b>}</span>
    </span>
  );
}

export function Postmark({ top, bottom, className = "" }: { top: string; bottom: string; className?: string }) {
  return (
    <svg className={`${s.mark} ${className}`} viewBox="0 0 210 110" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <circle cx="55" cy="55" r="50" /><circle cx="55" cy="55" r="38" />
      <path d="M112 22q12-9 24 0t24 0 24 0 24 0M112 44q12-9 24 0t24 0 24 0 24 0M112 66q12-9 24 0t24 0 24 0 24 0M112 88q12-9 24 0t24 0 24 0 24 0" />
      <text x="55" y="52" textAnchor="middle" fill="currentColor" stroke="none" fontSize="16" fontWeight="650">{top}</text>
      <text x="55" y="70" textAnchor="middle" fill="currentColor" stroke="none" fontSize="16" fontWeight="650">{bottom}</text>
    </svg>
  );
}

/** Addressed as you answer: who it goes to, who it's from. A line nobody has filled in stays ruled. */
export function Envelope({ look, to, where, from, company, mark, className = "" }: {
  look: Look; to?: string; where?: string; from?: string; company?: string; mark?: { top: string; bottom: string }; className?: string;
}) {
  const line = (v: string | undefined, label: string) => v ? <span>{v}</span> : <span className={s.blank}>{label}</span>;
  return (
    <div className={`${s.envelope} ${className}`} style={{ background: `var(--letter, ${look.paper})` }}>
      <div className={s.from}><small>From</small>{line(from, "Your name")}{line(company, "Your company")}</div>
      <div className={s.corner}><Stamp key={look.stamp} name={look.stamp} className={s.stuck} />{mark && <Postmark {...mark} className={s.struck} />}</div>
      <div className={s.to}><small>To</small><b>{line(to, "Who you want to reach")}</b>{line(where, "Where they are")}</div>
    </div>
  );
}
