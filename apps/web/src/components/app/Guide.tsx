"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { useJourney } from "./useJourney";
import { WALKTHROUGH, openWalkthrough } from "@/components/Walkthrough";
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

type Progress = { campaigns: number; rooms: number; links: number; booking: boolean; alerts: boolean };

/** Where this account is, read once when the guide opens. */
function useProgress(open: boolean): Progress | null {
  const [p, setP] = useState<Progress | null>(null);
  useEffect(() => {
    if (!open) return;
    const get = (u: string) => fetch(u).then((r) => r.json()).catch(() => ({}));
    void Promise.all([get("/api/campaigns"), get("/api/rooms"), get("/api/integrations")]).then(([c, r, i]) => {
      const rooms = (Array.isArray(r?.data) ? r.data : []) as { links: number }[];
      const ints = (Array.isArray(i?.data) ? i.data : []) as { kind: string; enabled: boolean }[];
      setP({
        campaigns: Array.isArray(c?.data) ? c.data.length : 0,
        rooms: rooms.length, links: rooms.reduce((n, x) => n + (x.links ?? 0), 0),
        booking: ints.some((x) => x.enabled && x.kind === "booking"),
        alerts: ints.some((x) => x.enabled && (x.kind === "slack" || x.kind === "webhook")),
      });
    });
  }, [open]);
  return p;
}

/** The whole job, step by step, each step knowing whether it's done. */
function useSteps(replies: number, open: boolean): Step[] {
  const p = useProgress(open) ?? { campaigns: 0, rooms: 0, links: 0, booking: false, alerts: false };
  const started = p.campaigns > 0;

  const journey = useJourney();
  const raw: Omit<Step, "status">[] = [
    {
      id: "profile", icon: "user", title: "Your profile",
      line: "Who the emails come from.",
      give: "Your name, company and what you offer.",
      does: ["Signs every email with your name", "Fills in your next campaign for you"],
      get: "Emails that sound like you wrote them.",
      href: "/app/settings", cta: "Edit profile",
    },
    {
      id: "audience", icon: "launch", title: "Who to reach",
      line: "Start with your website. Add a short description if we can’t identify your business.",
      give: "Your website or a sentence about your offer and the businesses you want to reach.",
      does: ["Reads your site and pulls out what you do, your market and stage", "Finds people who fit and checks every email address", "Writes a three-email sequence you can read before anything goes out"],
      get: "A plan: how many people fit, a sample of who they are, and the exact emails.",
      href: "/app/new", cta: started ? "Start another campaign" : "Start your first campaign",
      note: started ? `${p.campaigns} campaign${p.campaigns === 1 ? "" : "s"} so far` : "Your first 100 emails are free.",
    },
    {
      id: "room", icon: "deal-room", title: "Get your data room ready",
      line: "When someone says “send me more”, you send one link.",
      give: "Your deck, or ten minutes answering questions so we build one. Add financials, floor plans or anything else they'll ask for.",
      does: ["Builds a clean deck from your answers, and never invents a number", "Keeps every file in folders, with what each viewer can see", "Gives each prospect their own tracked link"],
      get: "A private room, and later: who opened it, which files, and which slides they read longest.",
      href: "/app/room", cta: p.rooms ? "Open your data room" : "Create your data room",
      note: p.links ? `${p.links} link${p.links === 1 ? "" : "s"} shared` : undefined,
    },
    {
      id: "booking", icon: "calendar", title: "Add your booking link",
      line: "The fastest way from a reply to a call.",
      give: "Your Calendly or Cal.com link.",
      does: ["Puts it in every drafted reply to someone interested", "Lets people pick a time without back-and-forth"],
      get: "Calls on your calendar instead of email threads.",
      href: "/app/integrations?connect=booking", cta: p.booking ? "Change booking link" : "Add booking link",
    },
    {
      id: "launch", icon: "send", title: "Launch campaign",
      line: "Approve it once. We set it up within 1 day, then it runs on its own.",
      give: "A pace: how many emails a day. Start around 30.",
      does: ["Sends from warmed inboxes, spread through the day", "Follows up twice, a few days apart, with something new to say", "Stops for anyone who replies or opts out, and when your emails run out"],
      get: "A steady flow of replies, without you touching it.",
      href: "/app/campaigns", cta: "See your campaigns",
    },
    {
      id: "replies", icon: "reply", title: "First replies",
      line: "The part that matters. You stay in the conversation.",
      give: "A few minutes a day.",
      does: ["Sorts every answer: interested, a question, or not now", "Drafts your reply with your booking link and data room in it", "Lists interested people together so you call them first"],
      get: "Meetings with people who already want to talk.",
      href: "/app/inbox", cta: replies ? `Answer ${replies} ${replies === 1 ? "reply" : "replies"}` : "Open the inbox",
      note: replies ? `${replies} waiting for you` : undefined,
    },
    {
      id: "alerts", icon: "notify", title: "Get alerts where you work",
      line: "Hear about a reply or a room visit within the minute.",
      give: "A Slack incoming-webhook link.",
      does: ["Posts every interested reply to your channel", "Tells you when someone opens your data room"],
      get: "No reply waits overnight.",
      href: "/app/integrations?connect=slack", cta: p.alerts ? "Manage alerts" : "Connect Slack",
    },
    {
      id: "learn", icon: "pitch-lab", title: "See what works",
      line: "Keep the angle that gets answers.",
      give: "A look once a week.",
      does: ["Reply and interest rates per campaign", "Which slides prospects read longest in your room", "A one-page PDF report you can share"],
      get: "A pitch that gets better every week.",
      href: "/app/analytics", cta: "Open analytics",
    },
  ];

  // The four setup steps are the ones on Overview and in the top bar. Everything else is optional.
  const four = journey.steps.map((x) => x.key);
  const isDone = (id: string) => journey.steps.find((x) => x.key === id)?.done ?? { room: p.links > 0, booking: p.booking, alerts: p.alerts }[id] ?? false;
  const order = [...four, ...raw.map((x) => x.id).filter((id) => !four.includes(id))];
  let current = false;
  return order.flatMap((id) => {
    const st = raw.find((x) => x.id === id);
    if (!st) return [];
    let status: Status = "next";
    if (isDone(id)) status = "done";
    else if (!four.includes(id)) status = "optional";
    else if (id === "replies" && started && !replies) status = "waiting";
    else if (!current) { status = "now"; current = true; }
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
  const [open, setOpen] = useState(false);
  const steps = useSteps(replies, open);
  const [expanded, setExpanded] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);

  const required = steps.slice(0, 4);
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
            <h2 id="guide-title" className={s.title}>From your website to your first calls.</h2>
            <p className={s.sub}>What you give, what FreshLien does, and what you get back at each step. Most people are set up in fifteen minutes.</p>
          </div>
          <button type="button" className={s.close} onClick={close} aria-label="Close guide"><Icon name="x" size="sm" /></button>
        </header>

        <button type="button" className={s.video} onClick={() => { close(); openWalkthrough(); }}>
          <span className={s.thumb} style={{ backgroundImage: `url(${WALKTHROUGH.poster})` }}><span className={s.thumbPlay}><Icon name="play" size="sm" /></span></span>
          <span className={s.videoText}><b>Watch how it works</b><small>The whole flow in the real app, from brief to booked call · {WALKTHROUGH.length}</small></span>
          <Icon name="arrow-right" size="sm" />
        </button>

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
          <p>You can read every email before launch and pause any campaign in one click. Stuck? <Link href="/book" onClick={() => setOpen(false)}>Book 30 minutes with us</Link>.</p>
        </footer>
      </div>
    </>
  );
}
