"use client";

import { useEffect, useState } from "react";
import type { IconName } from "@/components/icons";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";

// The five steps to a first reply. Home shows them as a path; the top bar shows the count.
// One definition, so both always agree.

export type JourneyStep = { key: string; icon: IconName; n: number; title: string; we: string; href: string; cta: string; done: boolean };
type Facts = { campaigns: number; running: number; sent: number; replies: number; rooms: number };

let cache: Promise<Facts> | null = null;
function load(): Promise<Facts> {
  cache ??= Promise.all([
    fetch("/api/campaigns").then((r) => r.json()).catch(() => ({})),
    fetch("/api/rooms").then((r) => r.json()).catch(() => ({})),
  ]).then(([c, r]) => {
    const list = (Array.isArray(c?.data) ? c.data : []) as { status: string; contacted: number; replies: number }[];
    return {
      campaigns: list.length,
      running: list.filter((x) => x.status === "active" || x.status === "launching" || x.status === "review").length,
      sent: list.reduce((n, x) => n + (x.contacted || 0), 0),
      replies: list.reduce((n, x) => n + (x.replies || 0), 0),
      rooms: Array.isArray(r?.data) ? r.data.length : 0,
    };
  });
  return cache;
}
/** Call after something that changes a step (a launch, a new room). */
export function refreshJourney() { cache = null; }

/**
 * `ready`: every fact is in (the top bar's setup count waits for it). `pending`: the account or the
 * campaign and room facts are still loading, so a step can't say yet whether it's done. Home shows
 * the path at once and lets only each step's status wait.
 */
export function useJourney(): { steps: JourneyStep[]; done: number; ready: boolean; pending: boolean } {
  const { account, loaded, project } = useAccount();
  const { profile } = useProfile();
  const [f, setF] = useState<Facts | null>(null);
  useEffect(() => { if (loaded && account.signedIn) void load().then(setF); }, [loaded, account.signedIn]);
  const property = project?.vertical === "real_estate";
  const steps: JourneyStep[] = [
    { key: "profile", icon: "user", n: 1, title: "Your profile", we: "Set your sender name, company and offer.", href: "/app/settings", cta: "Edit profile", done: Boolean((profile.name || account.name) && (project?.offer || project?.website || profile.offer)) },
    { key: "deck", icon: "file", n: 2, title: property ? "Your brochure" : "Your deck", we: property ? "A clean brochure buyers can open from any email." : "Prepare the pitch deck you’ll share with investors.", href: "/app/room/deck", cta: "Build", done: (f?.rooms ?? 0) > 0 },
    { key: "audience", icon: "people", n: 3, title: "Who to reach", we: property ? "Buyers, family offices or brokers, in the markets you choose." : "Choose investors by stage, sector and region.", href: "/app/new", cta: "Choose", done: (f?.campaigns ?? 0) > 0 },
    { key: "launch", icon: "launch", n: 4, title: "Launch campaign", we: "Approve your contacts, emails and daily limit.", href: "/app/new", cta: "Start", done: (f?.running ?? 0) > 0 || (f?.sent ?? 0) > 0 },
    { key: "replies", icon: "inbox", n: 5, title: "First replies", we: "Track interest and move conversations forward.", href: "/app/pipeline", cta: "Open", done: (f?.replies ?? 0) > 0 },
  ];
  const pending = !loaded || (account.signedIn && f === null);
  return { steps, done: steps.filter((t) => t.done).length, ready: loaded && account.signedIn && f !== null, pending };
}
