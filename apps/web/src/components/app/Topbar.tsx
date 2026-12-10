"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";
import { openPalette } from "./CommandPalette";
import { openGuide } from "./Guide";
import { crumbsFor } from "./nav";
import { useAccount } from "./useAccount";
import s from "./topbar.module.css";

type Step = { key: string; label: string; why: string; href: string; done: boolean };

// What the checklist needs beyond the account: fetched once per page load.
let extras: Promise<{ campaigns: number; alerts: boolean; booking: boolean }> | null = null;
function loadExtras() {
  extras ??= Promise.all([
    fetch("/api/campaigns").then((r) => r.json()).catch(() => ({})),
    fetch("/api/integrations").then((r) => r.json()).catch(() => ({})),
  ]).then(([c, i]) => {
    const rows = (Array.isArray(i?.data) ? i.data : []) as { kind: string; enabled: boolean }[];
    return {
      campaigns: Array.isArray(c?.data) ? c.data.length : 0,
      alerts: rows.some((r) => r.enabled && (r.kind === "slack" || r.kind === "webhook")),
      booking: rows.some((r) => r.enabled && r.kind === "booking"),
    };
  });
  return extras;
}

function useSetup(): { steps: Step[]; done: number } | null {
  const { account, loaded, project } = useAccount();
  const [x, setX] = useState<{ campaigns: number; alerts: boolean; booking: boolean } | null>(null);
  useEffect(() => { if (loaded && account.signedIn) void loadExtras().then(setX); }, [loaded, account.signedIn]);
  if (!loaded || !account.signedIn) return null;
  const steps: Step[] = [
    { key: "project", label: "Tell us what you offer", why: "The agent writes from your website and offer.", href: project ? "/app/settings" : "/app/new", done: Boolean(project?.offer || project?.website) },
    { key: "campaign", label: "Launch your first campaign", why: "100 emails are on us. Replies start in 2–5 days.", href: "/app/new", done: (x?.campaigns ?? 0) > 0 },
    { key: "booking", label: "Add your booking link", why: "Every drafted reply offers a time to talk.", href: "/app/integrations?connect=booking", done: Boolean(x?.booking) },
    { key: "alerts", label: "Get reply alerts in Slack", why: "Answer a hot reply within the hour.", href: "/app/integrations?connect=slack", done: Boolean(x?.alerts) },
  ];
  return { steps, done: steps.filter((t) => t.done).length };
}

function Ring({ value }: { value: number }) {
  const r = 7, c = 2 * Math.PI * r;
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" className={s.ring}>
      <circle cx="9" cy="9" r={r} fill="none" stroke="var(--line-2)" strokeWidth="2.2" />
      <circle cx="9" cy="9" r={r} fill="none" stroke={value >= 1 ? "var(--ok)" : "var(--orange)"} strokeWidth="2.2" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 9 9)" />
    </svg>
  );
}

function Setup() {
  const setup = useSetup();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  if (!setup) return null;
  const { steps, done } = setup;
  const all = done === steps.length;
  const next = steps.find((t) => !t.done);
  return (
    <div className={s.setup} ref={wrap}>
      <button className={s.chip} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen(!open)}>
        <Ring value={done / steps.length} />
        <span className={all ? s.ok : s.warnText}>{all ? "Ready" : `Setup ${done}/${steps.length}`}</span>
        <span className={s.chipSub}>{all ? "Everything's connected" : next?.label}</span>
      </button>
      <div className={s.pop} role="dialog" aria-label="Setup" data-open={open} inert={!open}>
        <div className={s.popHead}>
          <div className={s.bigRing}><Ring value={done / steps.length} /><b className="num">{Math.round((done / steps.length) * 100)}%</b></div>
          <div>
            <p className={s.popTitle}>{all ? "You're fully set up" : "Get the most out of FreshLien"}</p>
            <p className={s.popSub}>{all ? "Campaigns run, replies reach you, and every answer offers a time." : "Each step makes replies land faster. Most people finish in five minutes."}</p>
          </div>
        </div>
        <ol className={s.steps}>
          {steps.map((t) => (
            <li key={t.key} data-done={t.done || undefined}>
              <Link href={t.href} className={s.step}>
                <span className={s.tick}>{t.done ? <Icon name="check" size="xs" /> : null}</span>
                <span className={s.stepText}><b>{t.label}</b><small>{t.why}</small></span>
                {!t.done && <Icon name="arrow-right" size="sm" className={s.stepGo} />}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** The bar above every app page: where you are, search, setup progress, help. */
export function Topbar() {
  const path = usePathname();
  const crumbs = crumbsFor(path);
  return (
    <header className={s.bar}>
      <nav className={s.crumbs} aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <Icon name="chevron-right" size="xs" className={s.sep} />}
            {c.href && i < crumbs.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined} data-last={i === crumbs.length - 1 || undefined}>{c.label}</span>}
          </Fragment>
        ))}
      </nav>
      <button className={s.search} onClick={openPalette}>
        <Icon name="search" size="sm" />
        <span>Search campaigns and people, or ask the agent</span>
        <kbd className="kbd">⌘K</kbd>
      </button>
      <div className={s.right}>
        <Setup />
        <button className={s.chip} onClick={() => openGuide()}><Icon name="info" size="sm" /><span>Help</span></button>
      </div>
    </header>
  );
}
