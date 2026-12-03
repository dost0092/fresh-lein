"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { SectionHead, Stamp } from "./Stamp";
import s from "./landing.module.css";

type Feature = { title: string; body: string; href: string };
type Tab = { id: string; label: string; features: Feature[] };

const TABS: Tab[] = [
  {
    id: "agent", label: "Agent",
    features: [
      { title: "Plans the whole campaign", body: "Say who you need in one sentence. The agent researches your market, picks the roles and companies, and hands you a plan to approve.", href: "/app/agent" },
      { title: "Reads your deck or website", body: "Drop a PDF, PowerPoint, Word file or a link. It works out your company, market and stage, then sets up the search.", href: "/#start" },
      { title: "Does everything the app does", body: "Pause a campaign, change a budget, check replies or export a list: ask in plain words and it's done.", href: "/app/agent" },
      { title: "Works from Claude and Cursor", body: "Connect the MCP server and run FreshLien from the AI tools you already use.", href: "/app/integrations#mcp" },
    ],
  },
  {
    id: "discovery", label: "Discovery",
    features: [
      { title: "Real people, checked emails", body: "Millions of professional contacts. Every email is checked before anything is sent, so you don't burn your domain on bounces.", href: "/app/leads" },
      { title: "Why each person fits", body: "Every match comes with a fit score and the reason: their stage, sector, location and past deals.", href: "/app" },
      { title: "Companies, not just people", body: "Search by market, size and location, then pick the right roles inside each company.", href: "/app/leads" },
      { title: "Any market", body: "Investors in London, buyers in Florida, banks in Germany. Every country and every industry.", href: "/solutions/fundraising" },
    ],
  },
  {
    id: "outreach", label: "Outreach",
    features: [
      { title: "Emails that sound like you", body: "Short, personal notes that say why you're writing to that person. No templates that read like templates.", href: "/app/campaigns" },
      { title: "Follow-ups with a new angle", body: "Each follow-up says something new instead of \"just bumping this\". Stops the moment someone replies.", href: "/app/campaigns" },
      { title: "Any volume, hard caps", body: "From 5 emails to 10,000. Daily budget caps the agent can never go past. Pause any time.", href: "/pricing" },
      { title: "Nothing sends without you", body: "The agent plans freely. Launching is always your click. Real sender name, one-click opt-out.", href: "/app/sending" },
    ],
  },
  {
    id: "inbox", label: "Inbox",
    features: [
      { title: "Replies sorted by intent", body: "Interested, question, not now, wrong person. The ones who said yes come first.", href: "/app/inbox" },
      { title: "Answers drafted for you", body: "The agent writes your reply with the context of the whole thread. You read it and press send.", href: "/app/inbox" },
      { title: "Notes and stage per lead", body: "Track every conversation from first reply to closed, without a separate CRM.", href: "/app/inbox" },
      { title: "Book the call", body: "Your booking link goes into replies so interested people pick a time straight away.", href: "/book" },
    ],
  },
  {
    id: "reporting", label: "Reporting",
    features: [
      { title: "Campaign insights", body: "Opens, replies and interest per campaign, so you know what's working this week.", href: "/app/analytics" },
      { title: "Pitch lab", body: "See which angle gets replies from which kind of person, and where readers stop in your deck.", href: "/app/analytics" },
      { title: "Reports for your board or client", body: "A clean PDF report in one click. Ready to forward.", href: "/app/report" },
      { title: "Take your list anywhere", body: "Export people, replies and leads to CSV or Sheets whenever you like.", href: "/app/leads" },
    ],
  },
];

/** A small, real-looking moment from the product for each tab. Example data, labelled as such. */
function Scene({ id }: { id: string }) {
  if (id === "agent") return (
    <div className={s.scene}>
      <div className={s.prompt}><Icon name="agent" size="sm" />Find seed funds in London that back B2B software</div>
      <dl className={s.plan}>
        <div><dt>Who</dt><dd>120 partners and angels</dd></div>
        <div><dt>Where</dt><dd>United Kingdom</dd></div>
        <div><dt>Message</dt><dd>Short note + your deck</dd></div>
        <div><dt>Pace</dt><dd>40 a day · capped at $30</dd></div>
      </dl>
      <Stamp className={s.sceneStamp} top="Plan approved" bottom="ready to send" />
    </div>
  );
  if (id === "discovery") return (
    <div className={s.scene}>
      {[["AR", "Alex Rivera", "Partner · Northgate Seed", 94], ["JM", "Jordan Miles", "Principal · Miles Family Office", 91], ["SO", "Sam Okafor", "Angel · Robotics", 88], ["RC", "Riley Chen", "Associate · Brickline", 84]].map(([i, n, r, f]) => (
        <div key={n as string} className={s.person}>
          <span className={s.ava}>{i}</span>
          <span className={s.who}><b>{n}</b><small>{r}</small></span>
          <span className={s.fit}><i style={{ width: `${f}%` }} /></span>
          <span className={`num ${s.fitNum}`}>{f}%</span>
        </div>
      ))}
      <p className={s.sceneFoot}><Icon name="mail-check" size="xs" />Every email checked before it's used</p>
    </div>
  );
  if (id === "outreach") return (
    <div className={s.scene}>
      <div className={s.letter}>
        <div className={s.letterHead}><span>To</span>Alex Rivera</div>
        <div className={s.letterHead}><span>Subject</span>Proptech data, raising $1.5M</div>
        <p>Hi Alex, you backed Rentwise last year, so I thought this might be close to your thesis. We help…</p>
      </div>
      <ol className={s.timeline}>
        <li data-on="true"><b>Day 0</b>First note</li>
        <li data-on="true"><b>Day 3</b>New angle: traction</li>
        <li><b>Day 7</b>Short last nudge</li>
      </ol>
    </div>
  );
  if (id === "inbox") return (
    <div className={s.scene}>
      {[["Interested", "ok", "Jordan Miles", "This is in our range. Free Thursday at 3?"], ["Question", "warn", "Dana Brooks", "What's the rehab estimate on the roof?"], ["Not now", "", "Priya Shah", "Mid-audit until March, try us then."]].map(([tag, tone, n, q]) => (
        <div key={n} className={s.replyRow}>
          <span className={`tag ${tone ? `tag-${tone}` : ""}`}><i />{tag}</span>
          <span className={s.who}><b>{n}</b><small>{q}</small></span>
        </div>
      ))}
      <div className={s.drafted}><Icon name="draft" size="xs" />Answer drafted for Jordan · send when you're ready</div>
    </div>
  );
  return (
    <div className={s.scene}>
      <div className={s.bars} aria-hidden="true">
        {[22, 34, 30, 48, 56, 44, 68].map((h, i) => <i key={i} style={{ height: `${h}%` }} data-last={i === 6} />)}
      </div>
      <dl className={s.kpis}>
        <div><dt>Reply rate</dt><dd>12%</dd></div>
        <div><dt>Interested</dt><dd>9</dd></div>
        <div><dt>Best angle</dt><dd>Traction</dd></div>
      </dl>
    </div>
  );
}

export function Capabilities() {
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(0);
  const t = TABS[tab];

  return (
    <section id="capabilities" className={s.section}>
      <div className="container">
        <SectionHead n="01" label="What it does" title={<>Everything between <em>hello</em> and <em>yes</em></>}>
          <div className={s.seg} role="tablist" aria-label="Capabilities">
            {TABS.map((x, i) => (
              <button key={x.id} type="button" role="tab" aria-selected={tab === i} data-on={tab === i} onClick={() => { setTab(i); setOpen(0); }}>{x.label}</button>
            ))}
          </div>
        </SectionHead>

        <div className={s.capBody} data-reveal>
          <div className={s.sheet}>
            <div className={s.sheetBar}><span className="label-mono">{t.label}</span><span className="label-mono">Example</span></div>
            <div className={s.sheetBody} key={t.id}><Scene id={t.id} /></div>
          </div>

          <div className={s.accordion}>
            {t.features.map((f, i) => (
              <div key={`${t.id}-${f.title}`} className={s.accItem} data-open={open === i}>
                <button type="button" className={s.accHead} aria-expanded={open === i} onClick={() => setOpen(i)}>
                  <span className={s.accNum}>{String(i + 1).padStart(2, "0")}</span>
                  <span className={s.accTitle}>{f.title}</span>
                  <Icon name={open === i ? "minus" : "plus"} size="sm" />
                </button>
                <div className={s.accPanel}>
                  <div>
                    <p>{f.body}</p>
                    <Link href={f.href} className={s.inkLink}>See it in the app <Icon name="arrow-right" size="xs" /></Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
