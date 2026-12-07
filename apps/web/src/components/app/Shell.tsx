"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { useTheme } from "@/components/ThemeToggle";
import { Tooltip } from "@/components/ui/Tooltip";
import { PLANS } from "@/lib/plans";
import { clearLocalAccount } from "@/lib/accountSync";
import { hasSupabase } from "@/lib/supabase/config";
import { useWorkspace } from "@/lib/workspace";
import { openPalette } from "./CommandPalette";
import { GuideButton, GuidePanel } from "./Guide";
import { accountItems, isActive, primaryNav, secondaryNav } from "./nav";
import { useProfile } from "./useProfile";
import s from "./app.module.css";

export function useReplyCount() {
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

/**
 * A small menu button: opens on click, ArrowDown or Enter; arrows / Home / End move between
 * items; Escape closes and returns focus to the trigger. Same open motion as the landing dropdown.
 */
function useMenu() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = () => Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);

  const close = useCallback((refocus = false) => { setOpen(false); if (refocus) trigger.current?.focus(); }, []);
  const show = (focus: "first" | "last" | null = null) => {
    setOpen(true);
    if (focus) requestAnimationFrame(() => { const l = items(); (focus === "first" ? l[0] : l[l.length - 1])?.focus(); });
  };

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);

  const triggerProps = {
    ref: trigger,
    "aria-expanded": open,
    "aria-haspopup": "menu" as const,
    onClick: () => (open ? close() : show()),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "ArrowDown" || ((e.key === "Enter" || e.key === " ") && !open)) { e.preventDefault(); show("first"); }
      if (e.key === "ArrowUp") { e.preventDefault(); show("last"); }
    },
  };
  const menuProps = {
    role: "menu" as const,
    "data-open": open,
    inert: !open,
    onKeyDown: (e: React.KeyboardEvent) => {
      const l = items();
      const i = l.indexOf(document.activeElement as HTMLElement);
      const go = (n: number) => { e.preventDefault(); l[(n + l.length) % l.length]?.focus(); };
      if (e.key === "ArrowDown") go(i + 1);
      else if (e.key === "ArrowUp") go(i - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(l.length - 1);
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") setOpen(false);
    },
  };
  return { open, wrap, triggerProps, menuProps, close };
}

function MoreMenu({ active }: { active: boolean }) {
  const path = usePathname();
  const m = useMenu();
  const row = (n: (typeof secondaryNav)[number]) => (
    <Link key={n.href} href={n.href} role="menuitem" tabIndex={-1} className={`${s.menuItem} ${isActive(path, n.href) ? s.menuOn : ""}`}
      aria-current={isActive(path, n.href) ? "page" : undefined}>
      <Icon name={n.icon} size="md" />{n.label}
    </Link>
  );
  return (
    <div className={s.more} ref={m.wrap}>
      <button className={`${s.tab} ${active ? s.tabOn : ""}`} data-tab="more" {...m.triggerProps}>
        More <Icon name="chevron-down" size="sm" className={s.chev} />
      </button>
      <div className={s.menu} {...m.menuProps}>
        {secondaryNav.map(row)}
        <div className={s.menuSep} role="separator" />
        {accountItems.map(row)}
      </div>
    </div>
  );
}

function AccountMenu({ initials, name, company }: { initials: string; name: string; company: string }) {
  const m = useMenu();
  const { theme, toggle } = useTheme();
  return (
    <div className={s.more} ref={m.wrap}>
      <button className={s.avatar} aria-label="Account menu" {...m.triggerProps}>{initials}</button>
      <div className={`${s.menu} ${s.menuRight}`} {...m.menuProps}>
        <div className={s.menuHead}><b>{name || "Your workspace"}</b>{company && <span>{company}</span>}</div>
        <div className={s.menuSep} role="separator" />
        <Link href="/app/settings" role="menuitem" tabIndex={-1} className={s.menuItem}><Icon name="user" size="md" />Account settings</Link>
        <Link href="/app/billing" role="menuitem" tabIndex={-1} className={s.menuItem}><Icon name="billing" size="md" />Plan & billing</Link>
        <button type="button" role="menuitem" tabIndex={-1} className={s.menuItem} onClick={toggle}>
          <Icon name={theme === "dark" ? "sun" : "moon"} size="md" />{theme === "dark" ? "Light mode" : "Dark mode"}
        </button>
        <div className={s.menuSep} role="separator" />
        {hasSupabase ? (
          <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
            <button type="submit" role="menuitem" tabIndex={-1} className={s.menuItem}><Icon name="logout" size="md" />Sign out</button>
          </form>
        ) : (
          <p className={s.menuNote}>This workspace is saved in this browser. Accounts sync it everywhere once connected.</p>
        )}
      </div>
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
  const initials = (profile.name || profile.company || "You").split(/\s+/).map((w) => w[0]).join("").slice(0, 1).toUpperCase();

  // The active-tab underline is one element that slides between tabs.
  const tabsRef = useRef<HTMLElement>(null);
  const [ink, setInk] = useState<{ x: number; w: number; ready: boolean } | null>(null);
  const moreActive = [...secondaryNav, ...accountItems].some((n) => isActive(path, n.href));
  const activeKey = primaryNav.find((n) => isActive(path, n.href))?.href ?? (moreActive ? "more" : null);

  useLayoutEffect(() => {
    const measure = () => {
      const nav = tabsRef.current;
      const el = activeKey ? nav?.querySelector<HTMLElement>(`[data-tab="${activeKey}"]`) : null;
      if (!nav || !el) { setInk(null); return; }
      const x = el.getBoundingClientRect().left - nav.getBoundingClientRect().left;
      setInk((prev) => ({ x: x + 10, w: el.offsetWidth - 20, ready: prev !== null }));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [activeKey, replies]);

  return (
    <header className={s.bar}>
      <Link href="/app" className={s.brand} aria-label="Canvas"><LogoMark size={22} /><span>{profile.company || "FreshLien"}</span></Link>
      <nav className={s.tabs} aria-label="Workspace" ref={tabsRef}>
        {primaryNav.map(({ href, label }) => {
          const on = isActive(path, href);
          return (
            <Link key={href} href={href} data-tab={href} className={`${s.tab} ${on ? s.tabOn : ""}`} aria-current={on ? "page" : undefined}>
              {label}
              {href === "/app/inbox" && replies > 0 && <span className={`${s.count} ${s.countOn}`} aria-label={`${replies} unread`}>{replies}</span>}
            </Link>
          );
        })}
        <MoreMenu active={moreActive} />
        {ink && <span className={s.ink} data-ready={ink.ready} style={{ transform: `translateX(${ink.x}px)`, width: ink.w }} aria-hidden="true" />}
      </nav>
      <div className={s.barRight}>
        <GuideButton />
        {next && <Link href={next.href} className={`${s.chipBtn} ${s.next}`} aria-label={next.label}><span className={s.nextDot} /><span className={s.nextLabel}>{next.label}</span><Icon name="arrow-right" size="sm" /></Link>}
        <Tooltip label={`${plan.name} plan · emails used this month`} side="bottom">
          <Link href="/app/billing" className={`${s.chipBtn} ${s.meterChip}`} aria-label={`${used} of ${plan.monthlyEmails} emails used this month`}>
            <span className="num">{used}/{plan.monthlyEmails.toLocaleString()}</span>
          </Link>
        </Tooltip>
        <button className={`${s.chipBtn} ${s.kbdBtn}`} onClick={openPalette} aria-label="Search or jump (Command K)">
          <Icon name="search" size="sm" /><span className={s.kbdHint}>Search</span><kbd className="kbd">⌘</kbd><kbd className="kbd">K</kbd>
        </button>
        <AccountMenu initials={initials} name={profile.name} company={profile.company} />
      </div>
    </header>
  );
}

export function MobileTabs() {
  const path = usePathname();
  return (
    <nav className={s.mobileTabs} aria-label="App">
      {primaryNav.slice(0, 4).map(({ href, label, icon }) => (
        <Link key={href} href={href} className={isActive(path, href) ? s.mobileOn : ""} aria-current={isActive(path, href) ? "page" : undefined}><Icon name={icon} size="lg" />{label}</Link>
      ))}
      <button onClick={openPalette}><Icon name="search" size="lg" />More</button>
    </nav>
  );
}

/** The guide panel, outside the command bar so it can cover the viewport. */
export function AppGuide() {
  return <GuidePanel replies={useReplyCount()} />;
}
