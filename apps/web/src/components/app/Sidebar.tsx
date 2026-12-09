"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { LogoMark } from "@/components/Logo";
import { useTheme } from "@/components/ThemeToggle";
import { clearLocalAccount } from "@/lib/accountSync";
import { FREE_EMAILS } from "@/lib/plans";
import { hasSupabase } from "@/lib/supabase/config";
import { openPalette } from "./CommandPalette";
import { openGuide } from "./Guide";
import { accountItems, isActive, primaryNav, secondaryNav, type NavItem } from "./nav";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";
import s from "./sidebar.module.css";

export function useReplyCount() {
  const [n, setN] = useState(0);
  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((j) => {
      const list = Array.isArray(j?.data) ? j.data as { sentiment: string; locked?: boolean }[] : [];
      setN(list.filter((r) => r.sentiment === "interested" || r.sentiment === "question").length);
    }).catch(() => {});
  }, []);
  return n;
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
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const onMenuKey = useCallback((e: React.KeyboardEvent) => {
    const items = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length]?.focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length]?.focus(); }
  }, []);
  return { open, setOpen, wrap, trigger, onMenuKey };
}

function ProjectSwitcher() {
  const { account, project, pickProject } = useAccount();
  const m = usePopover();
  const name = project?.name || "FreshLien";
  return (
    <div className={s.switcher} ref={m.wrap}>
      <button ref={m.trigger} className={s.switchBtn} aria-haspopup="menu" aria-expanded={m.open} onClick={() => m.setOpen(!m.open)}>
        <span className={s.mark}><LogoMark size={18} /></span>
        <span className={s.switchText}>
          <b>{name}</b>
          <small>{project ? (project.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") || "Project") : "Your workspace"}</small>
        </span>
        <Icon name="chevron-down" size="sm" className={s.switchChev} />
      </button>
      <div className={s.pop} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
        <p className={s.popLabel}>Projects</p>
        {account.projects.length === 0 && <p className={s.popEmpty}>No projects yet. Your first one takes a minute.</p>}
        {account.projects.map((p) => (
          <button key={p.id} role="menuitem" className={s.popItem} onClick={() => { pickProject(p.id); m.setOpen(false); }}>
            <span className={s.popAvatar}>{p.name.slice(0, 1).toUpperCase()}</span>
            <span className={s.popName}>{p.name}</span>
            {project?.id === p.id && <Icon name="check" size="sm" />}
          </button>
        ))}
        <div className={s.popSep} />
        <Link href="/app/new?project=new" role="menuitem" className={s.popItem}><Icon name="plus" size="sm" />New project</Link>
      </div>
    </div>
  );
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

function Usage() {
  const { account, loaded, plan, meter } = useAccount();
  if (!loaded || !account.signedIn) return null;
  const low = account.balance < 20;
  return (
    <div className={s.usage}>
      <div className={s.usageHead}>
        <span>Emails left</span>
        <span className={s.planTag}>{plan.name}</span>
      </div>
      <p className={s.usageNum}>
        <b className="num">{account.balance.toLocaleString()}</b>
        <small>{account.plan === "free" ? `of ${FREE_EMAILS} free` : `${plan.emails.toLocaleString()} a month`}</small>
      </p>
      <div className={s.meter} aria-hidden="true"><span style={{ width: `${Math.round(meter * 100)}%` }} data-low={low || undefined} /></div>
      {!account.paid && Number.isFinite(account.freeRepliesLeft) && (
        <p className={s.usageNote}><Icon name="lock" size="xs" />{account.freeRepliesLeft} free {account.freeRepliesLeft === 1 ? "reply" : "replies"} to open</p>
      )}
      <Link href="/app/billing#emails" className={`btn btn-sm ${low ? "btn-signal" : "btn-outline"} ${s.usageBtn}`}>
        <Icon name="plus" size="sm" />Add emails
      </Link>
    </div>
  );
}

function AccountRow() {
  const { profile } = useProfile();
  const { account } = useAccount();
  const { theme, toggle } = useTheme();
  const m = usePopover();
  const name = profile.name || account.name || "Your account";
  const email = account.email || profile.email;
  return (
    <div className={s.account} ref={m.wrap}>
      <button ref={m.trigger} className={s.accountBtn} aria-haspopup="menu" aria-expanded={m.open} onClick={() => m.setOpen(!m.open)}>
        <span className={s.avatar}>{name.slice(0, 1).toUpperCase()}</span>
        <span className={s.switchText}><b>{name}</b>{email && <small>{email}</small>}</span>
        <Icon name="chevron-down" size="sm" className={s.switchChev} />
      </button>
      <div className={`${s.pop} ${s.popUp}`} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
        <Link href="/app/settings" role="menuitem" className={s.popItem}><Icon name="user" size="sm" />Account settings</Link>
        <button role="menuitem" className={s.popItem} onClick={() => { m.setOpen(false); openGuide(); }}><Icon name="info" size="sm" />How it works</button>
        <button role="menuitem" className={s.popItem} onClick={toggle}><Icon name={theme === "dark" ? "sun" : "moon"} size="sm" />{theme === "dark" ? "Light mode" : "Dark mode"}</button>
        <Link href="/book" role="menuitem" className={s.popItem}><Icon name="calendar" size="sm" />Book a call with us</Link>
        {hasSupabase && (
          <>
            <div className={s.popSep} />
            <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
              <button type="submit" role="menuitem" className={s.popItem}><Icon name="logout" size="sm" />Sign out</button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/** The app's left sidebar: project, pages, emails left, account. A drawer on small screens. */
export function Sidebar() {
  const path = usePathname();
  const replies = useReplyCount();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const close = () => setOpen(false);

  return (
    <>
      <header className={s.mobileBar}>
        <button className={s.menuBtn} onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Icon name="menu" size="md" /></button>
        <Link href="/app" className={s.mobileBrand}><LogoMark size={20} />FreshLien</Link>
        <button className={s.menuBtn} onClick={openPalette} aria-label="Search"><Icon name="search" size="md" /></button>
      </header>
      <div className={s.scrim} data-open={open} onClick={close} aria-hidden="true" />
      <aside className={s.side} data-open={open} aria-label="Workspace">
        <ProjectSwitcher />
        <button className={s.search} onClick={openPalette}>
          <Icon name="search" size="sm" /><span>Search or jump</span><kbd className="kbd">⌘K</kbd>
        </button>
        <Link href="/app/new" className={`btn btn-signal btn-sm ${s.newBtn}`} onClick={close}><Icon name="plus" size="sm" />New campaign</Link>
        <nav className={s.nav} aria-label="Pages">
          {primaryNav.map((n) => <NavLink key={n.href} item={n} badge={n.href === "/app/inbox" ? replies : undefined} onNavigate={close} />)}
          <p className={s.group}>Tools</p>
          {secondaryNav.map((n) => <NavLink key={n.href} item={n} onNavigate={close} />)}
        </nav>
        <div className={s.foot}>
          <Usage />
          {accountItems.map((n) => <NavLink key={n.href} item={n} onNavigate={close} />)}
          <AccountRow />
        </div>
      </aside>
    </>
  );
}
