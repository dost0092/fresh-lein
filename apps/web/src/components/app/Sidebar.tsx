"use client";

import { TutorialButton } from "./TutorialButton";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { CompanyLogo, Person } from "@/components/ui/Identity";
import { useTheme } from "@/components/ThemeToggle";
import { clearLocalAccount } from "@/lib/accountSync";
import { FREE_EMAILS } from "@/lib/plans";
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
    const items = Array.from(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"]') ?? []);
    if (!items.length) return;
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

function ProjectSwitcher({ onPick }: { onPick: () => void }) {
  const { account, project, pickProject } = useAccount();
  const m = usePopover();
  const name = project?.name || "Your workspace";
  return (
    <div className={s.switcher} ref={m.wrap}>
      <button ref={m.trigger} className={s.switchBtn} aria-haspopup="menu" aria-expanded={m.open} onClick={() => m.setOpen(!m.open)}>
        {project ? <CompanyLogo domain={project.website} name={project.name} size={30} /> : <span className={s.mark}><Icon name="folder" size="md" /></span>}
        <span className={s.switchText}>
          <b>{name}</b>
          <small>{project ? (project.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") || "Project") : (account.projects.length ? "Switch project" : "Create a project")}</small>
        </span>
        <Icon name="chevron-down" size="sm" className={s.switchChev} />
      </button>
      <div className={s.pop} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
        <p className={s.popLabel}>Projects</p>
        {account.projects.length === 0 && <p className={s.popEmpty}>No projects yet. Your first one takes a minute.</p>}
        {account.projects.map((p) => (
          <button key={p.id} role="menuitem" className={s.popItem} onClick={() => { pickProject(p.id); m.setOpen(false); onPick(); }}>
            <CompanyLogo domain={p.website} name={p.name} size={20} />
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

function AccountRow({ onNavigate }: { onNavigate: () => void }) {
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => {
    if (!/Mac|iPhone|iPad|iPod/.test(navigator.platform)) setModifier("Ctrl+");
  }, []);
  const { profile } = useProfile();
  const { account, plan } = useAccount();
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
    const items = panel.querySelectorAll<HTMLElement>('[role="menuitem"]');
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
        <span className={s.switchText}><b>{name}</b><small>{plan.name} plan</small></span>
        <Icon name="chevron-down" size="sm" className={s.switchChev} />
      </button>
      <div ref={menu} id="account-menu" aria-label="Account" className={`${s.pop} ${s.menu}`} role="menu" data-open={m.open} inert={!m.open} onKeyDown={m.onMenuKey}>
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
        </div>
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
            <form action="/auth/signout" method="post" onSubmit={clearLocalAccount}>
              <button type="submit" role="menuitem" className={s.popItem}><Icon name="logout" size="sm" /><span className={s.popName}>Sign out</span></button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/** The app's left sidebar: project, pages, emails left, account. A drawer on small screens. */
export function Sidebar({ collapsed }: { collapsed: boolean }) {
  const path = usePathname();
  const operator = Boolean(useAccount().account.operator);
  const router = useRouter();
  // ⌘, opens Settings, as in any desktop app.
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === ",") { e.preventDefault(); router.push("/app/settings"); return; }
      // "C" starts a campaign, unless you're typing somewhere.
      const t = e.target as HTMLElement | null;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "c" || e.key === "C")) { e.preventDefault(); router.push("/app/new"); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [router]);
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
        <div className={s.desktopBrand}><Logo href="/app" size={26} /></div>
        <div className={s.drawerHead}>
          <Logo href="/app" size={26} onNavigate={close} />
          <button ref={dismiss} type="button" className={s.menuBtn} onClick={close} aria-label="Close menu"><Icon name="x" size="md" /></button>
        </div>
        <ProjectSwitcher onPick={close} />
        <Link href="/app/new" className={s.newBtn} onClick={close} title="New campaign (C)"><span className={s.newPlus}><Icon name="plus" size="sm" /></span><span>New campaign</span><kbd className={s.newKey}>C</kbd></Link>
        <nav className={s.nav} aria-label="Pages">
          {navGroups.map((g) => (
            <div key={g.label} className={s.navGroup}>
              <p className={s.group}>{g.label}</p>
              {g.items.filter((n) => !n.adminOnly || operator).map((n) => <NavLink key={n.href} item={n} badge={n.href === "/app/inbox" ? replies : undefined} onNavigate={close} />)}
            </div>
          ))}
        </nav>
        <div className={s.foot}>
          <Usage />
          {accountItems.map((n) => <NavLink key={n.href} item={n} onNavigate={close} />)}
          <AccountRow onNavigate={close} />
        </div>
      </aside>
    </>
  );
}
