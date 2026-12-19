"use client";

import { PanelLeftClose } from "lucide-react";
import { TutorialButton } from "./TutorialButton";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { CompanyLogo, Person } from "@/components/ui/Identity";
import { useTheme } from "@/components/ThemeToggle";
import { clearLocalAccount } from "@/lib/accountSync";
import { PLANS } from "@/lib/plans";
import { hasSupabase } from "@/lib/supabase/config";
import { openPalette } from "./CommandPalette";
import { openGuide } from "./Guide";
import { accountItems, isActive, navGroups, type NavItem } from "./nav";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";
import s from "./sidebar.module.css";

export function useReplyCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((j) => {
      const list = Array.isArray(j?.data) ? j.data as { sentiment: string; locked?: boolean; needsReply?: boolean }[] : [];
      setN(list.filter((r) => r.needsReply && !r.locked && !["unsubscribe", "not_now"].includes(r.sentiment)).length);
    }).catch(() => {});
  }, []);
  return n;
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
  const low = account.balance < 20;
  const offer = account.plan === "free" && !account.paid;
  const total = account.sentThisMonth + account.balance;
  const meter = total ? account.balance / total : 0;
  return (
    <div className={s.usage}>
      <div className={s.usageHead}>
        <span>Emails left</span>
        <strong>{account.balance.toLocaleString()}</strong>
      </div>
      <div className={s.meter} title={`${account.sentThisMonth.toLocaleString()} sent this month · ${account.balance.toLocaleString()} left`} aria-hidden="true"><span style={{ width: `${Math.round(meter * 100)}%` }} data-low={low || undefined} /></div>
      <div className={s.usageHead}>
        <span className={s.planTag}>{plan.name}</span>
        <Link href="/app/billing#emails" onClick={onNavigate}>Add emails</Link>
      </div>
      {offer && <Link className={s.upgradeBtn} href="/app/billing#plans" onClick={onNavigate}>
        Upgrade to {PLANS.starter.name} <Icon name="arrow-right" size="sm" />
      </Link>}
    </div>
  );
}

function AccountRow({ onNavigate, modifier }: { onNavigate: () => void; modifier: string }) {
  const { profile } = useProfile();
  const { account, plan, project, pickProject } = useAccount();
  const { theme, set } = useTheme();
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
      <button ref={m.trigger} className={s.accountBtn} aria-haspopup="menu" aria-expanded={m.open} aria-controls="account-menu"
        onClick={() => toggle()} onKeyDown={e => {
          if (!m.open && (e.key === "ArrowDown" || e.key === "ArrowUp")) { e.preventDefault(); toggle(e.key === "ArrowUp"); }
        }}>
        <Person name={name} photo={account.avatar} size={28} />
        <span className={s.switchText}><b>{name}</b><small>{project?.name || "Personal workspace"}</small></span>
        <Icon name="chevron-down" size="sm" className={s.switchChev} />
      </button>
      <div ref={menu} id="account-menu" aria-label="Account" className={s.menu} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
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
          <Icon name={theme === "dark" ? "moon" : "sun"} size="sm" /><span className={s.popName}>Appearance</span>
          <span className={s.seg}>
            <button role="menuitemradio" aria-checked={theme === "light"} onClick={() => set("light")} title="Light mode" aria-label="Light"><Icon name="sun" size="xs" /></button>
            <button role="menuitemradio" aria-checked={theme === "dark"} onClick={() => set("dark")} title="Dark mode" aria-label="Dark"><Icon name="moon" size="xs" /></button>
          </span>
        </div>
        <div className={s.popSep} />
        <button role="menuitem" className={s.popItem} onClick={() => { close(); openGuide(); }}><Icon name="info" size="sm" /><span className={s.popName}>How FreshLien works</span></button>
        <button role="menuitem" className={s.popItem} onClick={() => { close(); openPalette(); }}><Icon name="command" size="sm" /><span className={s.popName}>Search and shortcuts</span><kbd className={s.kbd}>{modifier}K</kbd></button>
        <Link href="/book" role="menuitem" className={s.popItem} onClick={close}><Icon name="calendar" size="sm" /><span className={s.popName}>Talk to the team</span></Link>
        {!account.paid && account.signedIn && (
          <Link href="/app/billing#plans" role="menuitem" className={`${s.popItem} ${s.upgrade}`} onClick={close}><Icon name="upgrade" size="sm" /><span className={s.popName}>Upgrade plan</span></Link>
        )}
        {hasSupabase && (
          <>
            <div className={s.popSep} />
            <form id="workspace-signout" action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
              <button type="submit" role="menuitem" className={s.popItem}><Icon name="logout" size="sm" /><span className={s.popName}>Sign out</span></button>
            </form>
          </>
        )}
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
  return (
    <div className={s.navGroup}>
      <button className={s.group} type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {group.label}<Icon name={expanded ? "chevron-down" : "chevron-right"} size="xs" />
      </button>
      {expanded && items.map((n) => <NavLink key={n.href} item={n} badge={n.href === "/app/inbox" ? replies : undefined} onNavigate={close} />)}
    </div>
  );
}

export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const path = usePathname();
  const operator = Boolean(useAccount().account.operator);
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => {
    if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setModifier("Ctrl+");
  }, []);
  const replies = useReplyCount();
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
        <TutorialButton />
        <button className={s.menuBtn} onClick={openPalette} aria-label="Search"><Icon name="search" size="md" /></button>
      </header>
      <div className={s.scrim} data-open={open} onClick={close} aria-hidden="true" />
      <aside id="workspace-sidebar" className={s.side} data-collapsed={collapsed} data-open={open} aria-label="Workspace">
        <div className={s.drawerHead}>
          <Logo href="/app" size={26} onNavigate={close} />
          <button ref={dismiss} type="button" className={s.menuBtn} onClick={close} aria-label="Close menu"><Icon name="x" size="md" /></button>
        </div>
        <AccountRow onNavigate={close} modifier={modifier} />
        <div className={s.tools}>
          <button className={s.search} type="button" aria-label="Search campaigns, people and pages" onClick={() => { close(); openPalette(); }}>
            <Icon name="search" size="md" /><span>Search</span><kbd className={s.kbd}>{modifier}K</kbd>
          </button>
          <Link href="/app/inbox" className={s.alerts} onClick={close} title="Open inbox"
            aria-label={replies ? `Inbox, ${replies} awaiting your reply` : "Open inbox"}>
            <Icon name="notify" size="md" />{replies > 0 && <i />}
          </Link>
        </div>
        <Link href="/app/new" aria-current={path === "/app/new" ? "page" : undefined} className={s.newBtn} onClick={close} title="New campaign (C)"><span className={s.newPlus}><Icon name="plus" size="sm" /></span><span>New campaign</span><kbd className={s.newKey}>C</kbd></Link>
        <nav className={s.nav} aria-label="Pages">
          {navGroups.map(g => <NavGroup key={g.label} group={g} operator={operator} close={close} replies={replies} />)}
          <div className={s.accountLinks}>
            {accountItems.map((n) => <NavLink key={n.href} item={n} onNavigate={close} />)}
          </div>
        </nav>
        <div className={s.foot}>
          <Usage onNavigate={close} />
          <div className={s.desktopBrand}>
            <Logo href="/app" size={22} />
            <button type="button" className={s.tool} onClick={openGuide} aria-label="Open FreshLien guide" title="Help"><Icon name="info" /></button>
            <button type="button" className={s.tool} aria-label="Collapse sidebar" title="Hide sidebar (Ctrl/⌘ B)" onClick={() => {
              const toggle = document.getElementById("sidebar-toggle");
              toggle?.focus();
              toggle?.click();
            }}><PanelLeftClose size={16} strokeWidth={1.5} aria-hidden="true" /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
