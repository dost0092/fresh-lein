"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Command, Search } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { PLANS } from "@/lib/plans";
import { useWorkspace } from "@/lib/workspace";
import { openPalette } from "./CommandPalette";
import { accountItems, isActive, primaryNav, secondaryNav } from "./nav";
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

/** The one thing to do next, based on where the user is. */
function useNextStep(replies: number): { label: string; href: string } | null {
  const ws = useWorkspace();
  if (!ws.ready) return null;
  if (ws.boards.length === 0 && ws.campaigns.length === 0) return { label: "Drop your deck", href: "/app" };
  const waiting = ws.boards.reduce((a, b) => a + b.deals.filter((d) => d.state === "approval").length, 0);
  if (waiting > 0) return { label: `${waiting} ready to stamp`, href: "/app" };
  if (replies > 0) return { label: `Answer ${replies} ${replies === 1 ? "reply" : "replies"}`, href: "/app/inbox" };
  if (!ws.room) return { label: "Verify your numbers", href: "/app/room" };
  const locked = ws.campaigns.reduce((a, c) => a + c.locked, 0);
  if (ws.plan === "free" && locked > 0) return { label: `Unlock ${locked} more`, href: "/app/billing" };
  return null;
}

function MoreMenu() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  const items = [...secondaryNav, ...accountItems];
  const activeInMore = items.some((n) => isActive(path, n.href));
  return (
    <div className={s.more} ref={ref}>
      <button className={`${s.tab} ${activeInMore ? s.tabOn : ""}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu">
        More <ChevronDown size={13} />
      </button>
      {open && (
        <div className={s.menu} role="menu">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" className={`${s.menuItem} ${isActive(path, href) ? s.menuOn : ""}`}><Icon size={14} /> {label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** One horizontal command bar. No sidebar: the canvas gets the full width. */
export function CommandBar() {
  const path = usePathname();
  const ws = useWorkspace();
  const { profile } = useProfile();
  const replies = useReplyCount();
  const next = useNextStep(replies);
  const plan = PLANS[ws.plan];
  const used = Math.min(ws.emailsUsed, plan.monthlyEmails);
  const initials = (profile.name || profile.company || "You").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className={s.bar}>
      <Link href="/app" className={s.brand} aria-label="Canvas"><LogoMark size={22} /><span>{profile.company || "FreshLien"}</span></Link>
      <nav className={s.tabs} aria-label="Workspace">
        {primaryNav.map(({ href, label }) => (
          <Link key={href} href={href} className={`${s.tab} ${isActive(path, href) ? s.tabOn : ""}`}>
            {label}
            {href === "/app/inbox" && replies > 0 && <span className={s.count}>{replies}</span>}
          </Link>
        ))}
        <MoreMenu />
      </nav>
      <div className={s.barRight}>
        {next && <Link href={next.href} className={s.next}><span className={s.nextDot} /><span className={s.nextLabel}>{next.label}</span><ArrowRight size={13} /></Link>}
        <Link href="/app/billing" className={s.meterChip} title={`${plan.name} plan · emails used this month`}>
          <span className="num">{used}/{plan.monthlyEmails.toLocaleString()}</span>
        </Link>
        <button className={s.kbdBtn} onClick={openPalette} aria-label="Search or jump (Command K)">
          <Search size={14} /><span className="kbd"><Command size={10} /></span><span className="kbd">K</span>
        </button>
        <ThemeToggle />
        <Link href="/app/settings" className={s.avatar} title={profile.name || "Settings"}>{initials}</Link>
      </div>
    </header>
  );
}

export function MobileTabs() {
  const path = usePathname();
  return (
    <nav className={s.mobileTabs} aria-label="App">
      {primaryNav.slice(0, 4).map(({ href, label, icon: Icon }) => (
        <Link key={href} href={href} className={isActive(path, href) ? s.mobileOn : ""}><Icon size={18} />{label}</Link>
      ))}
      <button onClick={openPalette}><Search size={18} />More</button>
    </nav>
  );
}
