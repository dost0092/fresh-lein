"use client";

import type { ReactNode } from "react";

/** Roving focus, with manual activation so exploring the tabs does not navigate. */
export function TabStrip({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return <div role="tablist" aria-label={label} className={className} onKeyDown={e => {
    if (e.metaKey || e.altKey || e.ctrlKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const tabs = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]:enabled'));
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (current < 0) return;
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (current + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus();
  }}>{children}</div>;
}
