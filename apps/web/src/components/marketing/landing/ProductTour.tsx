"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import { Flag, Person } from "@/components/ui/Identity";
import s from "./tour.module.css";

// The product, played like a short film: four chapters of the real workflow, on sample data.
// Each chapter re-mounts so its animations start from the top. It plays on its own while in view; any chapter can be picked.

type ChapterId = "brief" | "autopilot" | "replies" | "pipeline";
const CHAPTERS: { id: ChapterId; label: string; title: string; nav: string; crumb: [string, string]; toast: { icon: IconName; title: string; sub: string } }[] = [
  { id: "brief", label: "Website", title: "Identify likely buyers.", nav: "new", crumb: ["Outreach", "New campaign"],
    toast: { icon: "check", title: "Plan ready", sub: "Check the people and the email" } },
  { id: "autopilot", label: "Autopilot", title: "Review drafts and launch.", nav: "Campaigns", crumb: ["Outreach", "Recruiting agencies"],
    toast: { icon: "pen", title: "Written for one person", sub: "Ask about interview notes" } },
  { id: "replies", label: "Replies", title: "Review suggested answers.", nav: "Inbox", crumb: ["Conversations", "Inbox"],
    toast: { icon: "reply", title: "Daniel Okafor replied", sub: "Wants a call next week" } },
  { id: "pipeline", label: "Pipeline", title: "Track the next step.", nav: "Pipeline", crumb: ["Conversations", "Pipeline"],
    toast: { icon: "calendar", title: "Call booked", sub: "Daniel Okafor · Tue 10:00 ET" } },
];
const NAV: { group: string; items: { label: string; icon: IconName }[] }[] = [
  { group: "Outreach", items: [{ label: "Autopilot", icon: "home" }, { label: "Campaigns", icon: "campaign" }] },
  { group: "Conversations", items: [{ label: "Inbox", icon: "inbox" }, { label: "Pipeline", icon: "kanban" }, { label: "Hot leads", icon: "leads" }] },
  { group: "Materials & reports", items: [{ label: "Data Room", icon: "deal-room" }, { label: "Analytics", icon: "report" }] },
];
const LENGTH = 8000;

function Typed({ text, delay = 300, speed = 45 }: { text: string; delay?: number; speed?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(text.length); return; }
    let t: ReturnType<typeof setTimeout>;
    const step = (i: number) => { setN(i); if (i < text.length) t = setTimeout(() => step(i + 1), speed); };
    t = setTimeout(() => step(1), delay);
    return () => clearTimeout(t);
  }, [text, delay, speed]);
  return <>{text.slice(0, n)}<span className={s.caret} data-done={n >= text.length || undefined} /></>;
}

const at = (ms: number) => ({ animationDelay: `${ms}ms` });

function Brief() {
  const work = ["Looking up Northstar", "Identifying likely buyers", "Searching decision-makers in the United States", "Drafting the first email"];
  return (
    <div className={`${s.scene} ${s.center}`}>
      <h3 className={s.ask}>What’s your website?</h3>
      <div className={s.composer}>
        <p className={s.prompt}><Typed delay={1000} speed={32} text="northstar.example" /></p>
        <div className={s.cbar}>
          <span className={s.tool}><Icon name="link" size="xs" />Website</span>

          <i className={s.sep} />
          <span className={s.tool}><Flag market="US" size={13} />United States<Icon name="chevron-down" size="xs" /></span>
          <span className={s.tool}><Icon name="target" size="xs" />Sales<Icon name="chevron-down" size="xs" /></span>
          <span className={s.go} style={at(3900)}><Icon name="arrow-up" size="xs" /></span>
        </div>
      </div>
      <ol className={s.work}>
        {work.map((w, i) => (
          <li key={w} style={at(4300 + i * 700)}>
            <span className={s.mark}>
              <span className={s.spin} style={at(4300 + i * 700)}><Icon name="loader" size="xs" className="spin" /></span>
              <span className={s.tick} style={at(4300 + (i + 1) * 700)}><Icon name="check" size="xs" /></span>
            </span>
            {w}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Autopilot() {
  const people: [string, string, string, number][] = [
    ["Daniel Okafor", "Manager · Harbour Search", "Sent", 300], ["Priya Raman", "Owner · Lumen Search", "Sent", 600],
    ["Tom Becker", "Owner · Elm Search", "Writing", 900], ["Sara Haddad", "Manager · Oak Search", "Queued", 1200], ["Liam Chen", "Recruiter · Austin", "Queued", 1500],
  ];
  return (
    <div className={s.scene}>
      <div className={s.pageHead}>
        <div><p className={s.eyebrow}>Campaign</p><h3 className={s.h}>Recruiting agencies · United States</h3></div>
        <span className={s.live}><i />Running</span>
      </div>
      <div className={s.figs}>
        <div><small>Contacts</small><b>{people.length}</b></div>
        {["Sent", "Writing", "Queued"].map(status =>
          <div key={status}><small>{status}</small><b>{people.filter(person => person[2] === status).length}</b></div>
        )}
      </div>
      <div className={s.split}>
        <ul className={s.rows}>
          {people.map(([n, r, st, d]) => (
            <li key={n} style={at(d)} data-on={st === "Writing" || undefined}>
              <Person name={n} size={26} />
              <span className={s.pt}><b>{n}</b><small>{r}</small></span>
              <span className={s.st} data-st={st}>{st === "Writing" && <Icon name="loader" size="xs" className="spin" />}{st}</span>
            </li>
          ))}
        </ul>
        <div className={s.mail} style={at(1200)}>
          <p className={s.mailHead}><Icon name="pen" size="xs" />Writing to <b>Tom Becker</b></p>
          <p className={s.subject}><span>Subject</span>interview notes</p>
          <p className={s.body}><Typed delay={1800} speed={24} text={"Hi Tom,\n\nHow do recruiters at Elm Search turn interview notes into a shortlist? Northstar drafts a summary for each candidate.\n\nCan I send a sample summary?\n\nMaya"} /></p>
          <p className={s.mailFoot}><span>Plain text · no links</span><span>Sends 10:40 his time</span></p>
        </div>
      </div>
    </div>
  );
}

function Replies() {
  return (
    <div className={`${s.scene} ${s.inbox}`}>
      <div className={s.listCol}>
        <div className={s.folders}><span data-on>All replies</span><span>Interested</span><span>Questions</span></div>
        <ul className={s.rows}>
          <li className={s.new} data-on><Person name="Daniel Okafor" size={26} /><span className={s.pt}><b>Daniel Okafor</b><small>Happy to take a call next week…</small></span><span className={s.tag}>Wants a call</span></li>
          <li><Person name="Priya Raman" size={26} /><span className={s.pt}><b>Priya Raman</b><small>Can I see a sample?</small></span><span className={s.tag} data-tone="q">Question</span></li>
          <li><Person name="Sara Haddad" size={26} /><span className={s.pt}><b>Sara Haddad</b><small>Does it handle rescheduling?</small></span><span className={s.tag} data-tone="q">Question</span></li>
          <li><Person name="Jonas Meyer" size={26} /><span className={s.pt}><b>Jonas Meyer</b><small>Could you follow up in May?</small></span><span className={s.tag} data-tone="n">Not now</span></li>
        </ul>
      </div>
      <div className={s.reader}>
        <div className={s.msg}>
          <div className={s.from}><Person name="Daniel Okafor" size={30} /><span><b>Daniel Okafor</b><small>Manager, Harbour Search · 2 min ago</small></span></div>
          <p className={s.text}>Thanks Maya, could we see a candidate summary? Happy to take a call next week.</p>
        </div>
        <div className={s.draft}>
          <p className={s.draftLabel}><Icon name="draft" size="xs" />Drafted in your voice</p>
          <p className={s.draftText}><Typed delay={1700} speed={30} text="Hi Daniel, I can walk you through a candidate summary. Would Tuesday at 10 am ET work?" /></p>
          <div className={s.draftBar}><span className={s.file}><Icon name="file" size="xs" />Sample summary.pdf</span><span className={s.send} style={at(5300)}><Icon name="send" size="xs" />Send</span></div>
        </div>
      </div>
    </div>
  );
}

function Pipeline() {
  const groups: [string, string, [string, string, string, boolean?][]][] = [
    ["call", "Call booked", [["Daniel Okafor", "Harbour Search", "Tue 10:00", true]]],
    ["interested", "Interested", [["Priya Raman", "Lumen Search", "Send sample"], ["Sara Haddad", "Oak Search", "Offer a time"]]],
    ["replied", "Replied", [["Jonas Meyer", "Atlas Search", "Follow up"]]],
  ];
  return (
    <div className={s.scene}>
      <div className={s.pageHead}><div><p className={s.eyebrow}>Recruiting agencies</p><h3 className={s.h}>Pipeline</h3></div><span className={s.note}>Sample conversations</span></div>
      <div className={s.folders}><span data-on>All <i>{groups.flatMap(group => group[2]).length}</i></span>{groups.map(([key, label, rows]) => <span key={key}>{label} <i>{rows.length}</i></span>)}</div>
      <div className={s.groups}>
        {groups.map(([k, label, rows], gi) => (
          <div key={k} className={s.group} style={at(200 + gi * 300)}>
            <p className={s.gh}><span className={s.pill} data-stage={k}><i />{label}</span><span className={s.n}>{rows.length}</span></p>
            {rows.map(([n, f, next, moved]) => (
              <div key={n} className={s.prow} data-moved={moved || undefined}>
                <Person name={n} size={26} /><span className={s.pt}><b>{n}</b><small>{f}</small></span>
                <span className={s.next}>{moved && <Icon name="calendar" size="xs" />}{next}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const SCENES = { brief: Brief, autopilot: Autopilot, replies: Replies, pipeline: Pipeline };

export function ProductTour() {
  const [i, setI] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [seen, setSeen] = useState(false);
  const [entered, setEntered] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => { setSeen(e.isIntersecting); if (e.isIntersecting) setEntered(true); }, { threshold: 0.3 });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  const [manual, setManual] = useState(false);
  useEffect(() => {
    function selectChapter() {
      const chapter = CHAPTERS.findIndex((c) => c.id === location.hash.slice(1));
      if (chapter >= 0) {
        setManual(true);
        setI(chapter);
      }
    }
    selectChapter();
    window.addEventListener("hashchange", selectChapter);
    return () => window.removeEventListener("hashchange", selectChapter);
  }, []);
  const playing = seen && !reduced && !manual;
  // Time left in this chapter, so a pause resumes where the progress bar stopped.
  const left = useRef(LENGTH);
  useEffect(() => { left.current = LENGTH; }, [i]);
  useEffect(() => {
    if (!playing) return;
    const t0 = Date.now();
    const t = setTimeout(() => setI((n) => (n + 1) % CHAPTERS.length), left.current);
    return () => { clearTimeout(t); left.current = Math.max(0, left.current - (Date.now() - t0)); };
  }, [i, playing]);

  const ch = CHAPTERS[i];
  const Scene = SCENES[ch.id];

  return (
    <div id="tour" className={s.tour} ref={box} data-entered={entered || undefined}>
      <div className={s.chapters} role="group" aria-label="Tour chapters">
        {CHAPTERS.map((c, n) => (
          <button type="button" key={c.id} aria-pressed={n === i} className={s.chapter} onClick={() => { setManual(true); setI(n); }}>
            <b><span className={s.num}>0{n + 1}</span>{c.label}</b>
            <small>{c.title}</small>
            <span className={s.track}><span className={s.fill} data-state={n < i ? "done" : n === i ? (playing ? "play" : "hold") : "next"} style={{ animationDuration: `${LENGTH}ms` }} key={`${c.id}-${i}`} /></span>
          </button>
        ))}
      </div>
      {!reduced && <button type="button" className={s.toggle} onClick={() => setManual(!manual)}>
        {manual ? <Play size={14} /> : <Pause size={14} />} {manual ? "Play tour" : "Pause autoplay"}
      </button>}
      <div className={s.stage}>
        <span id="replies" className={s.anchor} /><span id="pipeline" className={s.anchor} />
        <div className={s.window} aria-label={`Product tour: ${ch.title}`} role="region">
          <div className={s.bar}>
            <span className={s.lights}><i /><i /><i /></span>
            <span className={s.url}><Icon name="lock" size="xs" />freshlien.com/app</span>
            <span className={s.sample}>Sample data</span>
          </div>
          <div className={s.app}>
            <aside className={s.side}>
              <div className={s.ws}><span className={s.wsMark}><LogoMark size={13} /></span><span><b>Northstar</b><small>Your workspace</small></span><Icon name="chevron-down" size="xs" /></div>
              <span className={s.newBtn} data-on={ch.nav === "new" || undefined}><span className={s.plus}><Icon name="plus" size="xs" /></span>New campaign<kbd>C</kbd></span>
              {NAV.map((g) => (
                <div key={g.group} className={s.navGroup}>
                  <p>{g.group}</p>
                  {g.items.map((n) => <span key={n.label} className={s.nav} data-on={n.label === ch.nav || undefined}><Icon name={n.icon} size="xs" />{n.label}</span>)}
                </div>
              ))}
            </aside>
            <div className={s.mainCol}>
              <div className={s.top}>
                <span className={s.crumb}>{ch.crumb[0]}<Icon name="chevron-right" size="xs" /><b>{ch.crumb[1]}</b></span>
                <span className={s.search}><Icon name="search" size="xs" />Search<kbd>⌘K</kbd></span>
                {ch.id !== "brief" && <span className={s.status}><i />Autopilot on</span>}
              </div>
              <div className={s.main} key={ch.id}><Scene /></div>
            </div>
          </div>
        </div>
        <div className={s.toast} key={`t-${ch.id}`} aria-hidden="true">
          <span className={s.toastIcon}><Icon name={ch.toast.icon} size="sm" /></span>
          <span><b>{ch.toast.title}</b><small>{ch.toast.sub}</small></span>
        </div>
      </div>
    </div>
  );
}
