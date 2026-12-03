"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import type { IconName } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import s from "./landing.module.css";

type Feature = { title: string; body: string; href: string };
type Tab = { id: string; label: string; chips: { icon: IconName; text: string }[]; features: Feature[] };

const TABS: Tab[] = [
  {
    id: "agent", label: "Agent",
    chips: [{ icon: "target", text: "94% fit" }, { icon: "raise", text: "Seed stage" }, { icon: "budget", text: "$500k round" }, { icon: "radar", text: "US · UK" }],
    features: [
      { title: "Plans the whole campaign", body: "Say who you need in one sentence. The agent researches your market, picks the roles and companies, and hands you a plan to approve.", href: "/app/agent" },
      { title: "Reads your deck or website", body: "Drop a PDF, PowerPoint, Word file or a link. It works out your company, market and stage, then sets up the search.", href: "/#start" },
      { title: "Does everything the app does", body: "Pause a campaign, change a budget, check replies or export a list: ask in plain words and it's done.", href: "/app/agent" },
      { title: "Works from Claude and Cursor", body: "Connect the MCP server and run FreshLien from the AI tools you already use.", href: "/app/integrations#mcp" },
    ],
  },
  {
    id: "discovery", label: "Discovery",
    chips: [{ icon: "people", text: "420 matches" }, { icon: "mail-check", text: "Email checked" }, { icon: "user", text: "Partner" }, { icon: "company", text: "Fintech" }],
    features: [
      { title: "Real people, checked emails", body: "Millions of professional contacts. Every email is checked before anything is sent, so you don't burn your domain on bounces.", href: "/app/leads" },
      { title: "Why each person fits", body: "Every match comes with a fit score and the reason: their stage, sector, location and past deals.", href: "/app" },
      { title: "Companies, not just people", body: "Search by market, size and location, then pick the right roles inside each company.", href: "/app/leads" },
      { title: "Any market", body: "Investors in London, buyers in Florida, banks in Germany. Every country and every industry.", href: "/solutions/fundraising" },
    ],
  },
  {
    id: "outreach", label: "Outreach",
    chips: [{ icon: "draft", text: "Draft ready" }, { icon: "followup", text: "Day 3 follow-up" }, { icon: "budget", text: "$40/day cap" }, { icon: "approve", text: "Approved" }],
    features: [
      { title: "Emails that sound like you", body: "Short, personal notes that mention why you're writing to that person. No templates that read like templates.", href: "/app/campaigns" },
      { title: "Follow-ups with a new angle", body: "Each follow-up says something new instead of \"just bumping this\". Stops the moment someone replies.", href: "/app/campaigns" },
      { title: "Any volume, hard caps", body: "From 5 emails to 10,000. Daily budget caps the agent can never go past. Pause any time.", href: "/pricing" },
      { title: "Nothing sends without you", body: "The agent plans freely. Launching is always your click. Real sender name, one-click opt-out.", href: "/app/sending" },
    ],
  },
  {
    id: "inbox", label: "Inbox",
    chips: [{ icon: "reply", text: "Interested" }, { icon: "draft", text: "Answer drafted" }, { icon: "calendar", text: "Thu 3:00 pm" }, { icon: "notify", text: "Hot lead" }],
    features: [
      { title: "Replies sorted by intent", body: "Interested, not now, wrong person, unsubscribe. The ones who said yes come first.", href: "/app/inbox" },
      { title: "Answers drafted for you", body: "The agent writes your reply with the context of the whole thread. You read it and press send.", href: "/app/inbox" },
      { title: "Notes and status per lead", body: "Track every conversation from first reply to closed, without a separate CRM.", href: "/app/inbox" },
      { title: "Book the call", body: "Your booking link goes into replies so interested people pick a time straight away.", href: "/book" },
    ],
  },
  {
    id: "reporting", label: "Reporting",
    chips: [{ icon: "report", text: "12% reply rate" }, { icon: "pitch-lab", text: "Angle B wins" }, { icon: "export", text: "PDF ready" }, { icon: "file-sheet", text: "CSV" }],
    features: [
      { title: "Campaign insights", body: "Opens, replies and interest per campaign, so you know what's working this week.", href: "/app/analytics" },
      { title: "Pitch lab", body: "See which angle gets replies from which kind of person, and where readers stop in your deck.", href: "/app/analytics" },
      { title: "Reports for your board or client", body: "A clean PDF report in one click. Ready to forward.", href: "/app/report" },
      { title: "Take your list anywhere", body: "Export people, replies and leads to CSV or Sheets whenever you like.", href: "/app/leads" },
    ],
  },
];

export function Capabilities() {
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(0);
  const t = TABS[tab];

  return (
    <section id="capabilities" className={s.section}>
      <div className="container">
        <div className={s.capHead} data-reveal>
          <h2 className="h-section">Platform <em>capabilities</em></h2>
          <div className={s.seg} role="tablist" aria-label="Capabilities">
            {TABS.map((x, i) => (
              <button key={x.id} type="button" role="tab" aria-selected={tab === i} data-on={tab === i} onClick={() => { setTab(i); setOpen(0); }}>{x.label}</button>
            ))}
          </div>
        </div>

        <div className={s.capBody} data-reveal>
          <div className={s.orbitCard} aria-hidden="true">
            <div className={s.orbit}>
              <span className={s.ring} data-r="1" />
              <span className={s.ring} data-r="2" />
              <span className={s.ring} data-r="3" />
              <span className={s.core}><LogoMark size={30} /></span>
              {t.chips.map((c, i) => (
                <span key={`${t.id}-${c.text}`} className={s.chip} data-p={i}><Icon name={c.icon} size="xs" />{c.text}</span>
              ))}
            </div>
          </div>

          <div className={s.accordion}>
            {t.features.map((f, i) => (
              <div key={`${t.id}-${f.title}`} className={s.accItem} data-open={open === i}>
                <button type="button" className={s.accHead} aria-expanded={open === i} onClick={() => setOpen(i)}>
                  <span>{f.title}</span>
                  <Icon name={open === i ? "minus" : "plus"} size="sm" />
                </button>
                <div className={s.accPanel}>
                  <div>
                    <p>{f.body}</p>
                    <Link href={f.href} className="btn btn-soft btn-sm">Learn more</Link>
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
