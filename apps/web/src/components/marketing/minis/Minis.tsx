"use client";

import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/ArrowIcon";
import { Icon } from "@/components/Icon";
import { Avatar } from "@/components/ui/kit";
import { Stage, useInView, useReducedMotion } from "./Stage";
import s from "./minis.module.css";

// Small, real-looking slices of the app for the landing feature cards. Sample data only,
// in the same style as the app's demo workspace.

const i = (n: number) => ({ ["--i" as string]: n }) as React.CSSProperties;

/** "Real people, verified": a contact list whose badges tick in. */
export function PeopleMini() {
  const people = [
    { name: "Alex Rivera", role: "Partner · Northgate Seed" },
    { name: "Priya Shah", role: "Angel · ex-fintech founder" },
    { name: "Marcus Webb", role: "GP · Lantern Fund" },
  ];
  return (
    <Stage>
      <div className={s.mini}>
        <div className={s.miniHead}><span>People · Pre-seed investors</span><span className="num">3 of 100</span></div>
        {people.map((p, n) => (
          <div key={p.name} className={`${s.row} ${s.seq}`} style={i(n)}>
            <Avatar name={p.name} size={28} />
            <div className={s.who}><b>{p.name}</b><span>{p.role}</span></div>
            <span className={s.verified} style={i(n)}><Icon name="check" size="xs" />Verified</span>
          </div>
        ))}
      </div>
    </Stage>
  );
}

/** "Follow-ups that think": three emails on a timeline, each a different angle. */
export function FollowupMini() {
  const steps = [
    { day: "Day 0", subject: "Quick intro", body: "You backed two proptech data tools this year, so…" },
    { day: "Day 3", subject: "The angle I missed", body: "One thing I left out: 40 landlords pay us today." },
    { day: "Day 7", subject: "Closing the loop", body: "Happy to send the deck, or leave it here." },
  ];
  return (
    <Stage>
      <div className={`${s.mini} ${s.timeline}`}>
        {steps.map((st, n) => (
          <div key={st.day} className={`${s.step} ${s.seq}`} style={i(n * 2)}>
            <span className={s.stepDot} />
            <span className={s.stepDay}>{st.day}</span>
            <div className={s.mail}><b>{st.subject}</b><span>{st.body}</span></div>
          </div>
        ))}
      </div>
    </Stage>
  );
}

/** "One inbox, drafts ready": an interested reply above the agent's draft. */
export function InboxMini() {
  return (
    <Stage>
      <div className={s.mini}>
        <div className={`${s.row} ${s.seq}`} style={i(0)}>
          <Avatar name="Alex Rivera" size={28} />
          <div className={s.who}>
            <b>Alex Rivera <span className="tag tag-ok"><i />Interested</span></b>
            <span>Sounds interesting. Can you send the deck?</span>
          </div>
          <span className={s.time}>2h</span>
        </div>
        <div className={`${s.draft} ${s.seq}`} style={i(3)}>
          <span className={s.draftLabel}><Icon name="draft" size="xs" /> Draft ready</span>
          <p>Hi Alex, deck attached. Happy to walk you through it Thursday<span className={s.caret} /></p>
          <div className={s.draftFoot}><span className="btn btn-signal btn-xs" role="presentation">Send <ArrowIcon /></span></div>
        </div>
      </div>
    </Stage>
  );
}

/** "Exports for every format": three files, slightly fanned. */
export function ExportsMini() {
  const files = [
    { name: "Campaign report", ext: "PDF", icon: "file" as const },
    { name: "Hot leads", ext: "CSV", icon: "file-sheet" as const },
    { name: "Replies", ext: "SHEET", icon: "file-sheet" as const },
  ];
  return (
    <Stage bleed={false} className={s.fanStage}>
      <div className={s.fan}>
        {files.map((f, n) => (
          <div key={f.ext} className={s.fileCard} style={i(n)}>
            <span className="icon-tile icon-tile-sm"><Icon name={f.icon} size="sm" /></span>
            <b>{f.name}</b>
            <em>{f.ext}</em>
            <span className={s.fileLines}><i /><i /><i /></span>
          </div>
        ))}
      </div>
    </Stage>
  );
}

/** "An agent, not a form": the request, then the agent's steps checking off in turn. */
export function AgentMini() {
  const steps = [
    { text: "Researching Atlanta investors", meta: "12 sources" },
    { text: "Found 180 active buyers, picked the best 5", meta: "verified" },
    { text: "Plan ready. Approve to send today", meta: "$12 / day" },
  ];
  const [ref, inView] = useInView<HTMLDivElement>();
  const reduced = useReducedMotion();
  const [tick, setTick] = useState(0); // 0: nothing, 1: you, then 2 per step (running, done)
  const total = 1 + steps.length * 2;

  useEffect(() => {
    if (!inView) return;
    if (reduced) { setTick(total); return; }
    let n = 0;
    const id = setInterval(() => { n += 1; setTick(n); if (n >= total) clearInterval(id); }, 450);
    return () => clearInterval(id);
  }, [inView, reduced, total]);

  return (
    <div ref={ref} className={s.agentWrap} aria-hidden="true" inert>
      <div className={`${s.mini} ${s.chat}`}>
        <div className={s.you} data-on={tick >= 1}>Find cash buyers for a duplex in Atlanta</div>
        {steps.map((st, n) => {
          const run = tick >= 2 + n * 2;
          const done = tick >= 3 + n * 2;
          return (
            <div key={st.text} className={s.agentStep} data-on={run}>
              <span className={s.stepIcon} data-done={done}>{done ? <Icon name="check" size="xs" /> : <Icon name="loader" size="xs" className="spin" />}</span>
              <span>{st.text}</span>
              <span className={s.stepMeta}>{done ? st.meta : "…"}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
