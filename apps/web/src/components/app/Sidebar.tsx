"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo, LogoMark } from "@/components/Logo";
import { CompanyLogo, Person } from "@/components/ui/Identity";
import { useTheme } from "@/components/ThemeToggle";
import { clearLocalAccount } from "@/lib/accountSync";
import { openPalette } from "./CommandPalette";
import { openGuide } from "./Guide";
import { openShortcuts } from "./Shortcuts";
import { needsAnswer } from "./useReplies";
import { accountItems, allNav, isActive, navGroups, rail, type NavItem, type RailEntry } from "./nav";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";
import { useSourced } from "./ui";
import type { Reply } from "@/lib/types";
import s from "./sidebar.module.css";

/** Replies waiting on an answer. The sample counts only where the page says it is a sample. */
export function useReplyCount({ sample = false }: { sample?: boolean } = {}) {
  const { data } = useSourced<Reply[]>("/api/inbox", { sample });
  return (Array.isArray(data) ? data : []).filter(needsAnswer).length;
}

function menuItems(root: HTMLElement | null) {
  return Array.from(root?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? [])
    .filter(item => item.getClientRects().length > 0);
}

/** Opens on click, closes on outside click, Escape or navigation. Arrow keys move between items. */
function usePopover() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const leave = (e: FocusEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("focusin", leave);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("focusin", leave); document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const onMenuKey = useCallback((e: React.KeyboardEvent) => {
    const items = menuItems(wrap.current);
    if (!items.length) return;
    if (["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) e.stopPropagation();
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[i <= 0 ? items.length - 1 : i - 1]?.focus(); }
    if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      items[e.key === "Home" ? 0 : items.length - 1].focus();
    }
  }, []);
  return { open, setOpen, wrap, trigger, onMenuKey };
}

function NavLink({ item, badge, onNavigate }: { item: NavItem; badge?: number; onNavigate: () => void }) {
  const path = usePathname();
  const on = isActive(path, item.href);
  return (
    <Link href={item.href} className={`${s.link} ${on ? s.linkOn : ""}`} aria-current={on ? "page" : undefined} onClick={onNavigate}>
      <Icon name={item.icon} size="md" />
      <span>{item.label}</span>
      {badge ? <span className={s.badge} aria-label={`${badge} need an answer`}>{badge}</span> : null}
    </Link>
  );
}

function Usage({ onNavigate }: { onNavigate: () => void }) {
  const { account, loaded, plan } = useAccount();
  if (!loaded || !account.signedIn) return null;
  // One line, so Billing and Settings above it always stay in view.
  return (
    <div className={s.usage} data-low={account.balance < 20 || undefined} title={`${account.sentThisMonth.toLocaleString()} sent this month · ${plan.name} plan`}>
      <span><strong>{account.balance.toLocaleString()}</strong> emails left</span>
      <Link href={account.paid ? "/app/billing#emails" : "/app/billing#plans"} onClick={onNavigate}>{account.paid ? "Add" : account.ready.billing ? "Upgrade" : "See plans"}</Link>
    </div>
  );
}

function AccountRow({ onNavigate, modifier, small }: { onNavigate: () => void; modifier: string; /** On the rail: only the picture. */ small?: boolean }) {
  const id = useId();
  const { profile } = useProfile();
  const { account, plan, project, pickProject } = useAccount();
  const { choice, set } = useTheme();
  const m = usePopover();
  const name = profile.name || account.name || "Your account";
  const email = account.email || profile.email;
  const close = () => { m.setOpen(false); onNavigate(); };
  const menu = useRef<HTMLDivElement>(null);
  const startAtEnd = useRef(false);
  useLayoutEffect(() => {
    const panel = menu.current;
    if (!m.open || !panel) return;
    const items = menuItems(panel);
    panel.scrollTop = startAtEnd.current ? panel.scrollHeight : 0;
    items[startAtEnd.current ? items.length - 1 : 0]?.focus({ preventScroll: true });
  }, [m.open]);
  const toggle = (last = false) => {
    startAtEnd.current = last;
    m.setOpen(!m.open);
  };
  return (
    <div className={s.account} ref={m.wrap}>
      <button ref={m.trigger} className={s.accountBtn} aria-haspopup="menu" aria-expanded={m.open} aria-controls={id} aria-label={small ? `${name}, account menu` : undefined}
        onClick={() => toggle()} onKeyDown={e => {
          if (!m.open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); toggle(e.key === "ArrowUp"); }
        }}>
        <Person name={name} photo={account.avatar} size={small ? 36 : 28} />
        {!small && <span className={s.switchText}><b>{name}</b><small>{project?.name || "Personal workspace"}</small></span>}
        {!small && <Icon name="chevron-down" size="sm" className={s.switchChev} />}
      </button>
      <div ref={menu} id={id} aria-label="Account" className={s.menu} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
        <div className={s.menuProfile}>
          <div className={s.menuWho}>
            <Person name={name} photo={account.avatar} size={36} />
            <div>
              <b>{name}</b>
              {email && <small>{email}</small>}
            </div>
          </div>
          <div className={s.menuPlan}>
            <span>{plan.name} plan</span>
            {account.signedIn && <small>{account.balance.toLocaleString()} {account.balance === 1 ? "email" : "emails"} left</small>}
          </div>
          {account.signedIn && !account.paid && Number.isFinite(account.freeRepliesLeft) && (
            <small>{account.freeRepliesLeft} free {account.freeRepliesLeft === 1 ? "reply" : "replies"} to open</small>
          )}
        </div>
        <div className={s.popSep} />
        <p className={s.popLabel}>Projects</p>
        {account.projects.map((p) => (
          <button key={p.id} role="menuitemradio" aria-checked={project?.id === p.id}
            className={s.popItem} onClick={() => { pickProject(p.id); close(); m.trigger.current?.focus(); }}>
            <CompanyLogo domain={p.website} name={p.name} size={20} />
            <span className={s.popName}>{p.name}</span>
            {project?.id === p.id && <Icon name="check" size="sm" />}
          </button>
        ))}
        <Link href="/app/new?project=new" role="menuitem" className={s.popItem} onClick={close}><Icon name="plus" size="sm" />New project</Link>
        <div className={s.popSep} />
        <Link href="/app/settings" role="menuitem" className={s.popItem} onClick={close}><Icon name="settings" size="sm" /><span className={s.popName}>Settings</span><kbd className={s.kbd}>{modifier},</kbd></Link>
        <Link href="/app/billing" role="menuitem" className={s.popItem} onClick={close}><Icon name="billing" size="sm" /><span className={s.popName}>Plan &amp; billing</span></Link>
        <div className={s.menuRow} role="group" aria-label="Appearance">
          <Icon name={choice === "system" ? "monitor" : choice === "dark" ? "moon" : "sun"} size="sm" /><span className={s.popName}>Appearance</span>
          <span className={s.seg}>
            <button role="menuitemradio" aria-checked={choice === "light"} onClick={() => set("light")} title="Light mode" aria-label="Light"><Icon name="sun" size="xs" /></button>
            <button role="menuitemradio" aria-checked={choice === "dark"} onClick={() => set("dark")} title="Dark mode" aria-label="Dark"><Icon name="moon" size="xs" /></button>
            <button role="menuitemradio" aria-checked={choice === "system"} onClick={() => set("system")} title="Match this device" aria-label="Match this device"><Icon name="monitor" size="xs" /></button>
          </span>
        </div>
        <div className={s.popSep} />
        <button role="menuitem" className={s.popItem} onClick={() => { close(); openGuide(); }}><Icon name="info" size="sm" /><span className={s.popName}>How FreshLien works</span></button>
        <button role="menuitem" className={s.popItem} onClick={() => { close(); openPalette(); }}><Icon name="search" size="sm" /><span className={s.popName}>Search</span><kbd className={s.kbd}>{modifier}K</kbd></button>
        <button role="menuitem" className={s.popItem} onClick={() => { close(); openShortcuts(); }}><Icon name="command" size="sm" /><span className={s.popName}>Keyboard shortcuts</span><kbd className={s.kbd}>?</kbd></button>
        <Link href="/book" role="menuitem" className={s.popItem} onClick={close}><Icon name="calendar" size="sm" /><span className={s.popName}>Talk to the team</span></Link>
        {!account.paid && account.signedIn && (
          <Link href="/app/billing#plans" role="menuitem" className={`${s.popItem} ${s.upgrade}`} onClick={close}><Icon name="upgrade" size="sm" /><span className={s.popName}>Upgrade plan</span></Link>
        )}
        <div className={s.popSep} />
        <button type="submit" form="workspace-logout" role="menuitem" className={s.popItem}><Icon name="logout" size="sm" /><span className={s.popName}>Log out</span></button>
      </div>
    </div>
  );
}

function NavGroup({ group, replies, operator, close }: {
  group: typeof navGroups[number]; replies: number; operator: boolean; close: () => void;
}) {
  const path = usePathname();
  const [expanded, setExpanded] = useState(true);
  const items = group.items.filter(item => !item.adminOnly || operator);
  const active = items.some(item => isActive(path, item.href));
  useEffect(() => { if (active) setExpanded(true); }, [active, path]);
  if (!items.length) return null;
  return (
    <div className={s.navGroup}>
      <button className={s.group} type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {group.label}<Icon name={expanded ? "chevron-down" : "chevron-right"} size="xs" />
      </button>
      {expanded && items.map((n) => <NavLink key={n.href} item={n} badge={n.href === "/app/inbox" ? replies : undefined} onNavigate={close} />)}
    </div>
  );
}

const pageOf = (href: string) => allNav.find((n) => n.href === href)!;

/** One place on the rail: an icon on a soft tile, its name under it. */
function RailLink({ item, badge }: { item: NavItem; badge?: number }) {
  const on = isActive(usePathname(), item.href);
  return (
    <Link href={item.href} className={s.spot} aria-current={on ? "page" : undefined}>
      <span className={s.tile}><Icon name={item.icon} size="lg" />{badge ? <i className={s.dotCount} aria-hidden="true">{badge > 99 ? "99+" : badge}</i> : null}</span>
      <span className={s.spotName}>{item.label}</span>
      {badge ? <span className="sr-only">, {badge} need an answer</span> : null}
    </Link>
  );
}

/** A place that holds a few pages. They open in a panel beside the rail. */
function RailMenu({ entry, operator }: { entry: Extract<RailEntry, { label: string }>; operator: boolean }) {
  const path = usePathname();
  const m = usePopover();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const pages = entry.pages.map((p) => ({ ...pageOf(p.href), line: p.line })).filter((p) => !p.adminOnly || operator);
  const on = pages.some((p) => isActive(path, p.href));
  // The rail can scroll, so the panel is placed from the button and kept on screen.
  useLayoutEffect(() => {
    if (!m.open || !panel.current || !m.trigger.current) return;
    const at = m.trigger.current.getBoundingClientRect();
    panel.current.style.left = `${at.right + 12}px`;
    panel.current.style.top = `${Math.max(12, Math.min(at.top - 8, innerHeight - panel.current.offsetHeight - 12))}px`;
  }, [m.open, m.trigger]);
  return (
    <div ref={m.wrap}>
      <button ref={m.trigger} type="button" className={s.spot} data-on={on || undefined} aria-expanded={m.open} aria-controls={id} onClick={() => m.setOpen(!m.open)}>
        <span className={s.tile}><Icon name={entry.icon} size="lg" /></span>
        <span className={s.spotName}>{entry.label}</span>
      </button>
      <div ref={panel} id={id} className={s.fly} data-open={m.open} inert={!m.open} role="group" aria-label={entry.label}>
        {pages.map((p) => (
          <Link key={p.href} href={p.href} aria-current={isActive(path, p.href) ? "page" : undefined} onClick={() => m.setOpen(false)}>
            <b>{p.label}</b><small>{p.line}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}

function RailBalance() {
  const { account, loaded } = useAccount();
  if (!loaded || !account.signedIn) return null;
  const n = account.balance;
  return (
    <Link href={account.paid ? "/app/billing#emails" : "/app/billing#plans"} className={s.balance} data-low={n < 20 || undefined}
      title={`${n.toLocaleString()} emails left. See plans.`} aria-label={`${n.toLocaleString()} emails left. Plan and billing`}>
      <b>{n >= 10000 ? `${Math.floor(n / 1000)}k` : n.toLocaleString()}</b><span>emails left</span>
    </Link>
  );
}

function Rail({ collapsed, replies, operator, modifier }: { collapsed: boolean; replies: number; operator: boolean; modifier: string }) {
  const path = usePathname();
  return (
    <aside id="workspace-rail" className={s.rail} data-collapsed={collapsed} aria-label="Workspace">
      <Link href="/app" className={s.mark} aria-label="FreshLien, go to Autopilot"><LogoMark size={36} /></Link>
      <nav className={s.railNav} aria-label="Pages">
        <Link href="/app/new" className={`${s.spot} ${s.spotNew}`} aria-current={path === "/app/new" ? "page" : undefined} aria-label="New campaign" title="New campaign (C)">
          <span className={s.tile}><Icon name="plus" size="lg" /></span><span className={s.spotName}>New</span>
        </Link>
        {rail.map((e) => "href" in e
          ? <RailLink key={e.href} item={pageOf(e.href)} badge={e.href === "/app/inbox" ? replies : undefined} />
          : <RailMenu key={e.label} entry={e} operator={operator} />)}
      </nav>
      <div className={s.railFoot}>
        <RailBalance />
        <RailLink item={pageOf("/app/settings")} />
        <button type="submit" form="workspace-logout" className={`${s.spot} ${s.spare}`}><span className={s.tile}><Icon name="logout" size="lg" /></span><span className={s.spotName}>Log out</span></button>
        <AccountRow onNavigate={() => {}} modifier={modifier} small />
      </div>
    </aside>
  );
}

export function Sidebar({ collapsed, replies }: { collapsed: boolean; replies: number }) {
  const path = usePathname();
  const operator = Boolean(useAccount().account.operator);
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => {
    if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setModifier("Ctrl+");
  }, []);
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const opener = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const mobile = matchMedia("(max-width: 900px)");
    const main = document.getElementById("workspace-main");
    const previous = document.body.style.overflow;
    const trigger = opener.current;
    const resize = () => { if (!mobile.matches) setOpen(false); };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector('#workspace-sidebar [aria-haspopup="menu"][aria-expanded="true"]')) setOpen(false);
    };
    mobile.addEventListener("change", resize);
    window.addEventListener("keydown", escape, true);
    if (main) main.inert = true;
    document.body.style.overflow = "hidden";
    dismiss.current?.focus();
    return () => {
      mobile.removeEventListener("change", resize);
      window.removeEventListener("keydown", escape, true);
      if (main) main.inert = false;
      document.body.style.overflow = previous;
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);
  const close = () => setOpen(false);

  return (
    <>
      <header className={s.mobileBar} inert={open}>
        <button ref={opener} aria-controls="workspace-sidebar" className={s.menuBtn} onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Icon name="menu" size="md" /></button>
        <Logo href="/app" size={24} />
        <button className={s.menuBtn} onClick={openPalette} aria-label="Search"><Icon name="search" size="md" /></button>
      </header>
      <div className={s.scrim} data-open={open} onClick={close} aria-hidden="true" />
      <Rail collapsed={collapsed} replies={replies} operator={operator} modifier={modifier} />
      <aside id="workspace-sidebar" className={s.side} data-open={open} aria-label="Workspace menu">
        <div className={s.drawerHead}>
          <Logo href="/app" size={26} onNavigate={close} />
          <button ref={dismiss} type="button" className={s.menuBtn} onClick={close} aria-label="Close menu"><Icon name="x" size="md" /></button>
        </div>
        <Link href="/app/new" aria-current={path === "/app/new" ? "page" : undefined} className={s.newBtn} onClick={close} title="New campaign (C)"><span className={s.newPlus}><Icon name="plus" size="sm" /></span><span>New campaign</span><kbd className={s.newKey}>C</kbd></Link>
        <nav className={s.nav} aria-label="Pages">
          {navGroups.map(g => <NavGroup key={g.label} group={g} operator={operator} close={close} replies={replies} />)}
        </nav>
        <div className={s.foot}>
          <div className={s.accountLinks}>
            {accountItems.map((n) => <NavLink key={n.href} item={n} onNavigate={close} />)}
            <form id="workspace-logout" action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
              <button type="submit" className={s.link}><Icon name="logout" size="md" /><span>Log out</span></button>
            </form>
          </div>
          <Usage onNavigate={close} />
          <AccountRow onNavigate={close} modifier={modifier} />
        </div>
      </aside>
    </>
  );
}
