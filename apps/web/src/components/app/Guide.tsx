"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { useWorkspace } from "@/lib/workspace";
import s from "./guide.module.css";

const SEEN = "fl-guide-seen";
const OPEN = "fl:guide";

/** Opens the guide from anywhere (command palette, empty states). */
export function openGuide() {
  window.dispatchEvent(new Event(OPEN));
}

type Status = "done" | "now" | "next" | "waiting" | "optional";

type Step = {
  id: string;
  icon: IconName;
  title: string;
  line: string;
  give: string;
  does: string[];
  get: string;
  href: string;
  cta: string;
  status: Status;
  note?: string;
};

const LABEL: Record<Status, string> = { done: "Done", now: "Up next", next: "Later", waiting: "Waiting on replies", optional: "Optional" };

/** The campaign, step by step, read from this workspace so each step knows where you are. */
function useSteps(replies: number): Step[] {
  const ws = useWorkspace();
  const deals = ws.boards.flatMap((b) => b.deals);
  const started = ws.boards.length > 0 || ws.campaigns.length > 0;
  const researched = deals.some((d) => d.dossier) || ws.campaigns.length > 0;
  const toStamp = deals.filter((d) => d.state === "approval").length;
  const sent = deals.some((d) => d.state === "dispatched" || d.state === "replied" || d.state === "locked") || ws.campaigns.length > 0;
  const people = deals.length;

  const raw: Omit<Step, "status">[] = [
    {
      id: "brief", icon: "file-up", title: "Tell FreshLien who you need",
      line: "One upload or one sentence is enough to start.",
      give: "Your pitch deck, your website, or a sentence like “seed investors for a fintech in Europe”.",
      does: ["Reads it and pulls out your market, stage and the ask", "Turns that into a search: roles, regions, company size", "Shows the brief on your canvas so you can check it"],
      get: "A brief and a live count of the people who match.",
      href: "/app", cta: started ? "Open your canvas" : "Drop your deck",
    },
    {
      id: "people", icon: "people", title: "Check who it found",
      line: "Real people with checked emails, not a scraped list.",
      give: "Nothing. Glance at the names and remove anyone you already know.",
      does: ["Researches each person: their firm and what they have done recently", "Finds one true reason they would want to hear from you, with the source", "Keeps anyone you have said not to contact off the list"],
      get: "A short dossier per person: why them, and where that came from.",
      href: "/app", cta: people ? `Draft dossiers for ${people} people` : "See the people",
      note: people ? `${people} people on your canvas` : undefined,
    },
    {
      id: "emails", icon: "draft", title: "Read every first email",
      line: "Short, specific, in your voice. You can edit any word.",
      give: "Two minutes of reading. Change anything that doesn’t sound like you.",
      does: ["Writes one email per person, under 50 words", "Opens with the reason from their dossier, never a generic line", "Keeps the subject short and plain, so it reads like a note from a person"],
      get: "Drafts that are ready to stamp.",
      href: "/app", cta: toStamp ? `Review ${toStamp} drafts` : "Review drafts",
      note: toStamp ? `${toStamp} waiting for you` : undefined,
    },
    {
      id: "stamp", icon: "approve", title: "Stamp to send, with a daily cap",
      line: "Nothing leaves until you hold the stamp.",
      give: "Your approval and a daily budget. The cap is a hard limit.",
      does: ["Sends from warmed-up mailboxes, spread through the day", "Stops at your cap, always", "Follows up when there is no answer (Pro and up)"],
      get: "A live campaign you can pause at any time.",
      href: sent ? "/app/campaigns" : "/app", cta: sent ? "See your campaigns" : "Stamp your first emails",
      note: "Your first 5 emails are free.",
    },
    {
      id: "room", icon: "deal-room", title: "Prove your numbers",
      line: "Investors trust what they can check.",
      give: "Read-only access to Stripe and GitHub. Never a secret key.",
      does: ["Checks revenue and shipping against what your deck says", "Seals the result into one read-only link", "Adds that link to every investor email"],
      get: "A Deal Room link that answers “are these numbers real?”.",
      href: "/app/room", cta: ws.room ? "Open your Deal Room" : "Build your Deal Room",
    },
    {
      id: "replies", icon: "reply", title: "Answer the replies",
      line: "The part that matters. You stay in the conversation.",
      give: "Your judgement. Read the thread, then send.",
      does: ["Sorts every answer: interested, a question, or not now", "Drafts a reply from the whole thread and your offer", "Moves warm people to Hot leads so you call them first"],
      get: "Meetings on your calendar.",
      href: "/app/inbox", cta: replies ? `Answer ${replies} ${replies === 1 ? "reply" : "replies"}` : "Open the inbox",
      note: replies ? `${replies} waiting for you` : undefined,
    },
    {
      id: "learn", icon: "pitch-lab", title: "See what works, then adjust",
      line: "Keep the angle that gets answers, drop the one that doesn’t.",
      give: "A look once a week.",
      does: ["Tracks sends, replies and interest per campaign", "Compares this week with the last", "Builds a one-page report you can share"],
      get: "A pitch that gets better every week.",
      href: "/app/analytics", cta: "Open Pitch lab",
    },
  ];

  const done: Record<string, boolean> = { brief: started, people: researched, emails: researched && toStamp === 0 && sent, stamp: sent, room: Boolean(ws.room), replies: false, learn: false };
  let current = false;
  return raw.map((st) => {
    let status: Status = "next";
    if (done[st.id]) status = "done";
    else if (st.id === "room") status = "optional";
    else if (st.id === "replies" && sent && !replies) status = "waiting";
    else if (!current && st.id !== "learn") { status = "now"; current = true; }
    return { ...st, status };
  });
}

function StepCard({ st, n, open, onToggle, onGo }: { st: Step; n: number; open: boolean; onToggle: () => void; onGo: () => void }) {
  return (
    <li className={s.step} data-status={st.status} data-open={open}>
      <button type="button" className={s.stepHead} onClick={onToggle} aria-expanded={open}>
        <span className={s.marker} aria-hidden="true">{st.status === "done" ? <Icon name="check" size="sm" /> : n}</span>
        <span className={s.stepTitle}>
          <b>{st.title}</b>
          <span>{st.line}</span>
        </span>
        <span className={s.status}>{LABEL[st.status]}</span>
      </button>
      {open && (
        <div className={s.stepBody}>
          <div className={s.lane}>
            <span className={s.laneLabel}><Icon name="user" size="xs" />You give</span>
            <p>{st.give}</p>
          </div>
          <div className={s.lane}>
            <span className={s.laneLabel}><Icon name="agent" size="xs" />FreshLien does</span>
            <ol className={s.does}>{st.does.map((d) => <li key={d}>{d}</li>)}</ol>
          </div>
          <div className={s.lane}>
            <span className={s.laneLabel}><Icon name="success" size="xs" />You get</span>
            <p>{st.get}</p>
          </div>
          <div className={s.stepFoot}>
            <Link href={st.href} className={`btn btn-sm ${st.status === "now" ? "btn-signal" : "btn-outline"}`} onClick={onGo}>{st.cta}<Icon name="arrow-right" size="xs" /></Link>
            {st.note && <span className={s.note}>{st.note}</span>}
          </div>
        </div>
      )}
    </li>
  );
}

/** The "Guide" button in the command bar. Shows a dot until the guide has been opened once. */
export function GuideButton() {
  const [seen, setSeen] = useState(true);
  useEffect(() => {
    const read = () => { try { setSeen(localStorage.getItem(SEEN) === "1"); } catch { /* storage unavailable */ } };
    read();
    window.addEventListener(OPEN, read);
    return () => window.removeEventListener(OPEN, read);
  }, []);
  return (
    <button type="button" className={s.trigger} onClick={openGuide} aria-haspopup="dialog">
      <Icon name="launch" size="sm" /><span className={s.triggerLabel}>Guide</span>
      {!seen && <span className={s.ping} aria-label="New" />}
    </button>
  );
}

/** The panel, mounted once at the app root (outside the blurred bar, so it can be fixed to the viewport). */
export function GuidePanel({ replies }: { replies: number }) {
  const path = usePathname();
  const steps = useSteps(replies);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  const required = steps.filter((x) => x.status !== "optional" && x.id !== "learn");
  const done = required.filter((x) => x.status === "done").length;
  const now = steps.find((x) => x.status === "now");

  useEffect(() => {
    const on = () => {
      try { localStorage.setItem(SEEN, "1"); } catch { /* storage unavailable */ }
      back.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    window.addEventListener(OPEN, on);
    return () => window.removeEventListener(OPEN, on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    setExpanded(now?.id ?? null);
    requestAnimationFrame(() => panel.current?.focus());
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() { setOpen(false); back.current?.focus(); }

  return (
    <>
      <div className={s.scrim} data-open={open} onClick={close} aria-hidden="true" />
      <div ref={panel} className={s.panel} data-open={open} role="dialog" aria-modal="true" aria-labelledby="guide-title" tabIndex={-1} inert={!open}>
        <header className={s.panelHead}>
          <div>
            <p className={s.eyebrow}>Guide</p>
            <h2 id="guide-title" className={s.title}>From one sentence to your first replies.</h2>
            <p className={s.sub}>What you give, what FreshLien does, and what comes back at every step. Nothing sends until you stamp it.</p>
          </div>
          <button type="button" className={s.close} onClick={close} aria-label="Close guide"><Icon name="x" size="sm" /></button>
        </header>

        <div className={s.progress}>
          <div className={s.progressText}><b className="tnum">{done} of {required.length}</b> steps done{now ? <> · up next: <span>{now.title}</span></> : null}</div>
          <div className={s.bar} role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={done}><i style={{ width: `${(done / required.length) * 100}%` }} /></div>
        </div>

        <ol className={s.steps}>
          {steps.map((st, i) => (
            <StepCard key={st.id} st={st} n={i + 1} open={expanded === st.id}
              onToggle={() => setExpanded((v) => (v === st.id ? null : st.id))} onGo={() => setOpen(false)} />
          ))}
        </ol>

        <footer className={s.panelFoot}>
          <Icon name="shield" size="sm" />
          <p>You approve every email, and the daily cap is a hard limit. <Link href="/app/agent" onClick={() => setOpen(false)}>Ask the agent</Link> if you get stuck.</p>
        </footer>
      </div>
    </>
  );
}
