"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import s from "./tour.module.css";

// The product, played like a short film: four chapters of the real workflow, on sample data.
// Each chapter re-mounts so its animations start from the top. Hover pauses; any chapter can be picked.

const CHAPTERS: { id: string; label: string; title: string; nav: string }[] = [
  { id: "brief", label: "Brief", title: "Say what you need. One website is enough.", nav: "New campaign" },
  { id: "autopilot", label: "Autopilot", title: "It finds each person and writes to them, one by one.", nav: "Campaigns" },
  { id: "replies", label: "Replies", title: "Replies arrive sorted, with an answer drafted.", nav: "Inbox" },
  { id: "pipeline", label: "Pipeline", title: "Everyone who answered, moving toward a yes.", nav: "Pipeline" },
];
const NAV: { label: string; icon: IconName }[] = [
  { label: "Home", icon: "home" }, { label: "New campaign", icon: "plus" }, { label: "Campaigns", icon: "campaign" },
  { label: "Inbox", icon: "inbox" }, { label: "Pipeline", icon: "kanban" }, { label: "Data Room", icon: "deal-room" },
];
const LENGTH = 7000;

function Typed({ text, delay = 300 }: { text: string; delay?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const step = (i: number) => { setN(i); if (i < text.length) t = setTimeout(() => step(i + 1), 55); };
    t = setTimeout(() => step(1), delay);
    return () => clearTimeout(t);
  }, [text, delay]);
  return <>{text.slice(0, n)}<span className={s.caret} data-done={n >= text.length || undefined} /></>;
}

function Brief() {
  const steps = ["Read northstar.so", "Find seed investors in the United States", "Write each one a short email, signed by Maya", "Send 30 a day, follow up twice"];
  return (
    <div className={s.scene}>
      <p className={s.kicker}>Raise money</p>
      <h3 className={s.h}>Brief your <em>autopilot.</em></h3>
      <div className={s.briefRow}>
        <div className={s.input}><span className={s.logoDot}>N</span><span><Typed text="northstar.so" /></span></div>
        <div className={s.chips}><span data-on>United States</span><span>Gulf (GCC)</span><span>UK</span></div>
        <div className={s.seg}><span>Pre-seed</span><span data-on>Seed</span><span>Series A</span></div>
      </div>
      <ol className={s.plan}>
        {steps.map((t, i) => <li key={t} style={{ animationDelay: `${1400 + i * 650}ms` }}><span><Icon name="check" size="xs" /></span>{t}</li>)}
      </ol>
      <span className={s.cta} style={{ animationDelay: "4300ms" }}><Icon name="launch" size="xs" />Start autopilot</span>
    </div>
  );
}

function Autopilot() {
  const people = [
    ["Daniel Okafor", "Partner · Harbour Seed", "Sent"], ["Priya Raman", "Principal · Lumen Ventures", "Sent"],
    ["Tom Becker", "Angel investor", "Writing"], ["Sara Haddad", "Family office · Dubai", "Queued"], ["Liam Chen", "Seed fund · Austin", "Queued"],
  ];
  return (
    <div className={s.scene}>
      <div className={s.campHead}>
        <div><p className={s.kicker}>Campaign</p><h3 className={s.h}>Seed round · United States</h3></div>
        <span className={s.live}><i />Running</span>
      </div>
      <div className={s.figs}>
        <div><small>Found</small><b>412</b></div><div><small>Sent today</small><b className={s.count}>23</b></div><div><small>Replies</small><b>6</b></div><div><small>Interested</small><b>3</b></div>
      </div>
      <ul className={s.people}>
        {people.map(([n, r, st], i) => (
          <li key={n} style={{ animationDelay: `${300 + i * 420}ms` }}>
            <span className={s.av}>{n.split(" ").map((w) => w[0]).join("")}</span>
            <span className={s.pt}><b>{n}</b><small>{r}</small></span>
            <span className={s.st} data-st={st}>{st === "Writing" && <Icon name="loader" size="xs" className="spin" />}{st}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Replies() {
  return (
    <div className={`${s.scene} ${s.inbox}`}>
      <ul className={s.list}>
        <li className={s.new}><span className={s.av}>DO</span><span className={s.pt}><b>Daniel Okafor</b><small>Happy to take a call next week…</small></span><span className={s.tag}><Icon name="calendar" size="xs" />Wants a call</span></li>
        <li><span className={s.av}>PR</span><span className={s.pt}><b>Priya Raman</b><small>Could you share the deck?</small></span><span className={s.tag} data-tone="q">Question</span></li>
        <li><span className={s.av}>JM</span><span className={s.pt}><b>Jonas Meyer</b><small>Not for this fund, but…</small></span><span className={s.tag} data-tone="n">Not now</span></li>
      </ul>
      <div className={s.reader}>
        <p className={s.msg}><b>Daniel Okafor</b> · Harbour Seed<br />Thanks Maya, this is squarely in our thesis. Happy to take a call next week. Could you send the deck ahead of it?</p>
        <div className={s.draft}>
          <p className={s.draftLabel}><Icon name="draft" size="xs" />Drafted in your voice</p>
          <p className={s.draftText}><Typed delay={1600} text="Hi Daniel, great to hear. Deck attached. Does Tuesday 10:00 or Thursday 15:00 ET work?" /></p>
          <span className={s.send} style={{ animationDelay: "5200ms" }}><Icon name="send" size="xs" />Send</span>
        </div>
      </div>
    </div>
  );
}

function Pipeline() {
  const groups: [string, string, [string, string, string][]][] = [
    ["call", "Call booked", [["Daniel Okafor", "Harbour Seed", "Tue 10:00"]]],
    ["interested", "Interested", [["Priya Raman", "Lumen Ventures", "Share the deck"], ["Sara Haddad", "Family office", "Offer a time"]]],
    ["replied", "Replied", [["Jonas Meyer", "Atlas Capital", "Follow up"]]],
  ];
  return (
    <div className={s.scene}>
      <div className={s.campHead}><div><p className={s.kicker}>Seed round 2027</p><h3 className={s.h}>Pipeline</h3></div></div>
      <div className={s.funnel}><span><small>Emailed</small><b>412</b></span><span><small>Replied</small><b>6</b></span><span><small>Interested</small><b>3</b></span><span><small>Calls</small><b className={s.count}>1</b></span></div>
      <div className={s.groups}>
        {groups.map(([k, label, rows], gi) => (
          <div key={k} className={s.group} style={{ animationDelay: `${200 + gi * 350}ms` }}>
            <p className={s.gh}><span className={s.pill} data-stage={k}><i />{label}</span><span className={s.n}>{rows.length}</span></p>
            {rows.map(([n, f, next]) => (
              <div key={n} className={s.prow}><span className={s.av}>{n.split(" ").map((w) => w[0]).join("")}</span><span className={s.pt}><b>{n}</b><small>{f}</small></span><span className={s.next}>{next}</span></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const SCENES = { brief: Brief, autopilot: Autopilot, replies: Replies, pipeline: Pipeline };

export function ProductTour() {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const playing = seen && !paused && !reduced;
  // Time left in this chapter, so a pause resumes where the progress bar stopped.
  const left = useRef(LENGTH);
  useEffect(() => { left.current = LENGTH; }, [at]);
  useEffect(() => {
    if (!playing) return;
    const t0 = Date.now();
    const t = setTimeout(() => setAt((i) => (i + 1) % CHAPTERS.length), left.current);
    return () => { clearTimeout(t); left.current = Math.max(0, left.current - (Date.now() - t0)); };
  }, [at, playing]);

  const ch = CHAPTERS[at];
  const Scene = SCENES[ch.id as keyof typeof SCENES];

  return (
    <div id="tour" className={s.tour} ref={box} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className={s.window} aria-label={`Product tour: ${ch.title}`} role="img">
        <div className={s.bar}>
          <span className={s.lights}><i /><i /><i /></span>
          <span className={s.url}><Icon name="lock" size="xs" />freshlien.com/app</span>
          <span className={s.sample}>Sample data</span>
        </div>
        <div className={s.app}>
          <div className={s.side}>
            <div className={s.proj}><span className={s.projLogo}>N</span><b>Northstar</b><Icon name="chevron-down" size="xs" /></div>
            <span className={s.newBtn}><Icon name="plus" size="xs" />New campaign</span>
            {NAV.map((n) => <span key={n.label} className={s.nav} data-on={n.label === ch.nav || undefined}><Icon name={n.icon} size="xs" />{n.label}</span>)}
            <div className={s.sideFoot}><LogoMark size={14} /><span>Autopilot on</span><i className={s.pulse} /></div>
          </div>
          <div className={s.main} key={ch.id}><Scene /></div>
        </div>
      </div>
      <div className={s.chapters} role="tablist" aria-label="Tour chapters">
        {CHAPTERS.map((c, i) => (
          <button key={c.id} role="tab" aria-selected={i === at} className={s.chapter} onClick={() => setAt(i)}>
            <span className={s.track}><span className={s.fill} data-state={i < at ? "done" : i === at ? (playing ? "play" : "hold") : "next"} style={{ animationDuration: `${LENGTH}ms` }} key={`${c.id}-${at}`} /></span>
            <b><span className={s.num}>0{i + 1}</span>{c.label}</b>
            <small>{c.title}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
