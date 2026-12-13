"use client";

import { useEffect, useState } from "react";
import { useAccount } from "./useAccount";
import { useProfile } from "./useProfile";

// The five steps to a first reply. Home shows them as a path; the top bar shows the count.
// One definition, so both always agree.

export type JourneyStep = { key: string; n: number; title: string; we: string; href: string; cta: string; done: boolean };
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
    { key: "profile", n: 1, title: "Your profile", we: "Your name, company and offer. Every email is written from it and signed by you.", href: "/app/settings", cta: "Fill in", done: Boolean((profile.name || account.name) && (project?.offer || project?.website || profile.offer)) },
    { key: "deck", n: 2, title: property ? "Your brochure" : "Your deck", we: property ? "A clean brochure buyers can open from any email." : "The deck investors open when they reply. We build or polish it.", href: "/app/room/deck", cta: "Build", done: (f?.rooms ?? 0) > 0 },
    { key: "audience", n: 3, title: "Who to reach", we: property ? "Buyers, family offices or brokers, in the markets you choose." : "Angels, seed funds and family offices that back companies like yours.", href: "/app/new", cta: "Choose", done: (f?.campaigns ?? 0) > 0 },
    { key: "launch", n: 4, title: "Autopilot on", we: "We find each person, write to them one by one and follow up twice.", href: "/app/new", cta: "Start", done: (f?.running ?? 0) > 0 || (f?.sent ?? 0) > 0 },
    { key: "replies", n: 5, title: "First replies", we: "Sorted by intent in your inbox and pipeline, with an answer drafted.", href: "/app/pipeline", cta: "Open", done: (f?.replies ?? 0) > 0 },
  ];
  const pending = !loaded || (account.signedIn && f === null);
  return { steps, done: steps.filter((t) => t.done).length, ready: loaded && account.signedIn && f !== null, pending };
}
