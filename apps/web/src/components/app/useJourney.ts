"use client";

import { useEffect, useState } from "react";
import type { IconName } from "@/components/icons";
import { sampleFor } from "@/lib/sample";
import { SAMPLE_EVENT, sampleHidden } from "@/lib/sampleClient";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";

// The four steps to a first reply. Home shows them as a path; the top bar shows the count.
// One definition, so both always agree.

export type JourneyStep = { key: string; icon: IconName; n: number; title: string; we: string; href: string; cta: string; done: boolean };
type Facts = { sample: boolean; campaigns: number; running: number; sent: number; replies: number };

let cache: Promise<Facts> | null = null;
function load(): Promise<Facts> {
  cache ??= fetch("/api/campaigns").then((r) => r.json()).catch(() => ({})).then((c) => {
    const own = Array.isArray(c?.data) ? c.data : null;
    // An admin presenting the sample sees it set up, like every other screen.
    const sample = own?.length === 0 && !sampleHidden();
    const list = (sample ? sampleFor("/api/campaigns") : own ?? []) as { status: string; contacted: number; replies: number }[];
    return {
      sample,
      campaigns: list.length,
      running: list.filter((x) => x.status === "active" || x.status === "launching" || x.status === "review" || x.status === "queued" || x.status === "setup").length,
      sent: list.reduce((n, x) => n + (x.contacted || 0), 0),
      replies: list.reduce((n, x) => n + (x.replies || 0), 0),
    };
  });
  return cache;
}
/** Call after something that changes a step (a launch, a reply). */
export function refreshJourney() { cache = null; }

/**
 * `ready`: every fact is in (the top bar's setup count waits for it). `pending`: the account or the
 * campaign facts are still loading, so a step can't say yet whether it's done. Home shows
 * the path at once and lets only each step's status wait.
 */
export function useJourney(): { steps: JourneyStep[]; done: number; ready: boolean; pending: boolean } {
  const { account, loaded, project } = useAccount();
  const { profile } = useProfile();
  const [f, setF] = useState<Facts | null>(null);
  useEffect(() => {
    if (!loaded || !account.signedIn) return;
    void load().then(setF);
    const again = () => { cache = null; void load().then(setF); };
    window.addEventListener(SAMPLE_EVENT, again);
    return () => window.removeEventListener(SAMPLE_EVENT, again);
  }, [loaded, account.signedIn]);
  const property = project?.vertical === "real_estate";
  const steps: JourneyStep[] = [
    { key: "profile", icon: "user", n: 1, title: "Your profile", we: "Your name, your company, what you sell.", href: "/app/settings", cta: "Edit profile", done: Boolean(f?.sample || ((profile.name || account.name) && (project?.offer || project?.website || profile.offer))) },
    { key: "audience", icon: "people", n: 2, title: "Who to reach", we: property ? "Buyers, family offices or brokers, in the markets you choose." : "Customers, investors, partners. You pick.", href: "/app/new", cta: "Choose", done: (f?.campaigns ?? 0) > 0 },
    { key: "launch", icon: "launch", n: 3, title: "Launch campaign", we: "Say yes to the emails. It starts in about an hour.", href: "/app/new", cta: "Start", done: (f?.running ?? 0) > 0 || (f?.sent ?? 0) > 0 },
    { key: "replies", icon: "inbox", n: 4, title: "First replies", we: "See who wrote back, and answer.", href: "/app/inbox", cta: "Open", done: (f?.replies ?? 0) > 0 },
  ];
  const pending = !loaded || (account.signedIn && f === null);
  return { steps, done: steps.filter((t) => t.done).length, ready: loaded && account.signedIn && f !== null, pending };
}
