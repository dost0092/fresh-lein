"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Command, Plus, Search } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PLANS } from "@/lib/plans";
import { useWorkspace } from "@/lib/workspace";
import { openPalette } from "./CommandPalette";
import { accountItems, allNav, isActive, navSections } from "./nav";
import { useProfile } from "./useProfile";
import s from "./app.module.css";

function useReplyCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((j) => {
      const list = Array.isArray(j?.data) ? j.data as { sentiment: string }[] : [];
      setN(list.filter((r) => r.sentiment === "interested" || r.sentiment === "question").length);
    }).catch(() => {});
  }, []);
  return n;
}

export function Sidebar() {
  const path = usePathname();
  const { profile } = useProfile();
  const ws = useWorkspace();
  const replies = useReplyCount();
  const plan = PLANS[ws.plan];
  const used = Math.min(ws.emailsUsed, plan.monthlyEmails);
  const initials = (profile.name || profile.company || "You").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <aside className={s.sidebar}>
      <div className={s.ws}>
        <LogoMark size={28} />
        <div className={s.wsName}>
          <b>{profile.company || "My workspace"}</b>
          <span>{plan.name} plan</span>
        </div>
      </div>

      <button className={s.search} onClick={openPalette}>
        <Search size={14} /> Search or jump…
        <span className={s.kbdGroup}><span className="kbd"><Command size={10} /></span><span className="kbd">K</span></span>
      </button>
      <Link href="/app?new=1" className="btn btn-signal btn-sm" style={{ width: "100%", marginBottom: 4 }}><Plus size={14} /> New campaign</Link>

      {navSections.map((sec) => (
        <div key={sec.title}>
          <div className={s.sideSection}>{sec.title}</div>
          {sec.items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`${s.sideLink} ${isActive(path, href) ? s.sideActive : ""}`}>
              <Icon size={16} /> {label}
              {href === "/app/inbox" && replies > 0 && <span className={s.sideCount}>{replies}</span>}
            </Link>
          ))}
        </div>
      ))}

      <div className={s.sideBottom}>
        <div className={s.usage}>
          <div className={s.usageTop}>
            <span className="label-mono">Emails this month</span>
            <span className="mono" style={{ fontSize: 12 }}>{used}/{plan.monthlyEmails.toLocaleString()}</span>
          </div>
          <div className={s.meter}><span style={{ width: `${Math.max(4, (used / plan.monthlyEmails) * 100)}%` }} /></div>
          {ws.plan === "free" ? (
            <Link href="/app/billing" className="btn btn-ghost btn-sm">Unlock more <ArrowRight size={13} /></Link>
          ) : (
            <span className="muted" style={{ fontSize: 12 }}>{plan.name} · renews monthly</span>
          )}
        </div>
        {accountItems.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`${s.sideLink} ${isActive(path, href) ? s.sideActive : ""}`}><Icon size={16} /> {label}</Link>
        ))}
        <div className={s.user}>
          <span className={s.userAvatar}>{initials}</span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile.name || "Your name"}</div>
            <div className="muted" style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile.email || "Not signed in"}</div>
          </div>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}

export function MobileTabs() {
  const path = usePathname();
  const items = [navSections[0].items[0], navSections[0].items[1], navSections[0].items[2], navSections[0].items[3]];
  return (
    <nav className={s.mobileTabs} aria-label="App">
      {items.map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className={isActive(path, href) ? s.sideActive : ""}><Icon size={19} />{label}</Link>
      ))}
      <button onClick={openPalette}><Search size={19} />More</button>
    </nav>
  );
}

/** The one thing to do next, based on where the user is. */
function useNextStep(): { label: string; href: string } {
  const ws = useWorkspace();
  const { profile } = useProfile();
  const replies = useReplyCount();
  if (!ws.ready) return { label: "Loading…", href: "/app" };
  if (!ws.onboarded && !profile.name) return { label: "Set up your workspace", href: "/app/welcome" };
  if (ws.campaigns.length === 0) return { label: "Launch your free campaign", href: "/app?new=1" };
  if (replies > 0) return { label: `Answer ${replies} warm ${replies === 1 ? "reply" : "replies"}`, href: "/app/inbox" };
  const locked = ws.campaigns.reduce((a, c) => a + c.locked, 0);
  if (ws.plan === "free" && locked > 0) return { label: `Unlock ${locked} more people`, href: "/app/billing" };
  if (!profile.offer) return { label: "Tell the agent what you offer", href: "/app/settings" };
  return { label: "Plan your next campaign", href: "/app?new=1" };
}

export function TopBar() {
  const path = usePathname();
  const current = allNav.find((n) => isActive(path, n.href)) ?? (path.startsWith("/app/welcome") ? { label: "Welcome" } : { label: "Agent" });
  const next = useNextStep();
  return (
    <div className={s.topbar}>
      <div className={s.crumbs}>
        <span className="mono">freshlien</span><i>/</i><span className={s.topTitle}>{current.label}</span>
      </div>
      <div className={s.topRight}>
        <Link href={next.href} className={s.next}>
          <b>Next</b><span>{next.label}</span><ArrowRight size={14} />
        </Link>
      </div>
    </div>
  );
}
