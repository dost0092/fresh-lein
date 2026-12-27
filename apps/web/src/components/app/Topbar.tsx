"use client";

import { ThemeToggle } from "@/components/ThemeToggle";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { openPalette } from "./CommandPalette";
import { openGuide } from "./Guide";
import { crumbsFor } from "./nav";
import { usePageName } from "@/lib/pageTitle";
import { useJourney } from "./useJourney";
import { useSourced } from "./ui";
import { CAMPAIGNS_EVENT, sampleAllowed, setSampleHidden } from "@/lib/sampleClient";
import type { Campaign } from "@/lib/types";
import s from "./topbar.module.css";

function Ring({ value }: { value: number }) {
  const r = 7, c = 2 * Math.PI * r;
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={s.ring}>
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--line-2)" strokeWidth="2.2" />
      <circle cx="9" cy="9" r={r} fill="none" stroke={value >= 1 ? "var(--ok)" : "var(--signal)"} strokeWidth="2.2" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 9 9)" />
    </svg>
  );
}

function Setup() {
  const setup = useJourney();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); wrap.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const { steps, done } = setup;
  // Once everything is done there is nothing left to say here.
  if (!setup.ready || done === steps.length) return null;
  const next = steps.find((t) => !t.done);
  return (
    <div className={s.setup} ref={wrap} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <button className={s.chip} aria-expanded={open} aria-haspopup="dialog" aria-controls="setup-checklist" onClick={() => setOpen(!open)}>
        <Ring value={done / steps.length} />
        <span className={s.warnText}>{`Setup ${done}/${steps.length}`}</span>
        <span className={s.chipSub}>{next?.title}</span>
      </button>
      <div className={s.pop} id="setup-checklist" role="dialog" aria-label="Setup" data-open={open} inert={!open}>
        <div className={s.popHead}>
          <div className={s.bigRing}><Ring value={done / steps.length} /><b className="num">{Math.round((done / steps.length) * 100)}%</b></div>
          <div>
            <p className={s.popTitle}>On the way to your first reply</p>
            <p className={s.popSub}>A few steps, then you say go.</p>
          </div>
        </div>
        <ol className={s.steps}>
          {steps.map((t) => (
            <li key={t.key} data-done={t.done || undefined}>
              <Link href={t.href} className={s.step}>
                <span className={s.tick}>{t.done ? <Icon name="check" size="xs" /> : null}</span>
                <span className={s.stepText}><b>{t.title}</b><small>{t.we}</small></span>
                {!t.done && <Icon name="arrow-right" size="sm" className={s.stepGo} />}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** What is happening right now: Autopilot at work, or a workspace that is only a sample. */
function Status() {
  const { data, demo, error, loading, reload } = useSourced<Campaign[]>("/api/campaigns");
  useEffect(() => {
    window.addEventListener(CAMPAIGNS_EVENT, reload);
    return () => window.removeEventListener(CAMPAIGNS_EVENT, reload);
  }, [reload]);
  // Only admins get here: one click hides the sample, one click brings it back.
  if (demo) return <button type="button" className={s.status} data-tone="sample" title="Made-up people and results. Nothing here sends. Click to hide." onClick={() => setSampleHidden(true)}>Sample data</button>;
  if (sampleAllowed() && !loading && !error && data?.length === 0) return <button type="button" className={s.status} data-tone="sample" onClick={() => setSampleHidden(false)}>Show sample data</button>;
  const running = error ? [] : (data ?? []).filter((c) => c.status === "active");
  if (!running.length) return null;
  const auto = running.filter((c) => c.autopilot).length;
  return <Link href="/app/campaigns" className={s.status} title={`${running.length} running, ${auto} on Autopilot`}><i aria-hidden="true" />{auto ? "Autopilot on" : `${running.length} running`}</Link>;
}

/** The bar above every app page: where you are, search, setup progress, help. */
export function Topbar({ collapsed, toggle, replies }: { collapsed: boolean; toggle: () => void; /** Shown in the browser tab, so you see it from another one. */ replies: number }) {
  const path = usePathname();
  const named = usePageName(path);
  const [modifier, setModifier] = useState("⌘");
  useEffect(() => { if (!/Mac|iPhone|iPad/.test(navigator.platform)) setModifier("Ctrl "); }, []);
  const crumbs = crumbsFor(path).map((c) => c.label === "Details" && named ? { ...c, label: named } : c);
  // Client pages share one layout title; name the tab after where you are.
  const here = crumbs.filter((c) => c.label !== "Details").at(-1)?.label;
  useEffect(() => {
    if (!here) return;
    const name = `${replies ? `(${replies}) ` : ""}${here} · FreshLien`;
    // The router writes the layout title at its own time after navigation; ours goes back on top.
    const put = () => { if (document.title !== name) document.title = name; };
    put();
    const seen = new MutationObserver(put);
    seen.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => seen.disconnect();
  }, [here, path, replies]);
  return (
    <header className={s.bar}>
      <button type="button" id="sidebar-toggle" className={s.sidebarToggle} onClick={toggle}
        title={collapsed ? "Show sidebar (Ctrl/⌘ B)" : "Hide sidebar (Ctrl/⌘ B)"}
        aria-label={collapsed ? "Show sidebar" : "Hide sidebar"} aria-controls="workspace-sidebar" aria-expanded={!collapsed}>
        <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="2" y="3" width="16" height="14" rx="3" /><path d="M8 3v14" />
          {!collapsed && <path d="M4.5 7h1M4.5 10h1" strokeLinecap="round" />}
        </svg>
      </button>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <Icon name="chevron-right" size="xs" className={s.sep} />}
            {c.href && i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined} data-last={i === crumbs.length - 1 || undefined}>{c.label}</span>}
          </Fragment>
        ))}
      </nav>
      <div className={s.right}>
        <Setup />
        <Status />
        <button className={s.search} aria-label="Search campaigns, people and pages" onClick={openPalette}>
          <Icon name="search" size="sm" />
          <span>Search</span>
          <kbd className="kbd">{modifier}K</kbd>
        </button>
        <ThemeToggle />
        <button className={s.help} onClick={() => openGuide()} aria-label="Help" title="Help"><Icon name="info" size="sm" /></button>
      </div>
    </header>
  );
}
