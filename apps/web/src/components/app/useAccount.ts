"use client";

import { createContext, createElement, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { FREE_EMAILS, FREE_REPLIES, PLANS } from "@/lib/plans";
import type { AccountSummary, Project } from "@/lib/types";

// The account as the server sees it: plan, emails left, projects. One request shared by every
// component on the page; call refreshAccount() after anything that changes it.

const EVENT = "fl-account";
const PROJECT_KEY = "fl-project";

const empty: AccountSummary = {
  signedIn: false, email: "", name: "", plan: "free", paid: false, balance: 0, sentThisMonth: 0,
  freeRepliesLeft: FREE_REPLIES, renewsAt: null, projects: [], ready: { sending: false, accounts: false, billing: false },
};

const Initial = createContext<AccountSummary | null>(null);
const Work = createContext(false);
/** What the server already knew for this page: the account, and whether it likely has campaigns. */
export function InitialAccount({ value, work, children }: { value: AccountSummary | null; work: boolean; children: ReactNode }) {
  return createElement(Initial.Provider, { value }, createElement(Work.Provider, { value: work }, children));
}
/** True when Home should hold space for figures while the campaigns load. */
export const useExpectWork = () => useContext(Work);

let cache: AccountSummary | null = null;
let inflight: Promise<AccountSummary> | null = null;

function load(force = false): Promise<AccountSummary> {
  if (cache && !force) return Promise.resolve(cache);
  inflight ??= fetch("/api/account", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : empty))
    .then((a: AccountSummary) => {
      // JSON has no Infinity: a paid account's reply allowance comes back as null.
      cache = { ...empty, ...a, freeRepliesLeft: a.freeRepliesLeft ?? Infinity };
      return cache;
    })
    .catch(() => cache ?? empty)
    .finally(() => { inflight = null; });
  return inflight;
}

export function refreshAccount() {
  void load(true).then(() => window.dispatchEvent(new Event(EVENT)));
}

export function useAccount() {
  // Start from what the server read, so server and client render the same HTML;
  // the newer cached account (if any) is applied right after hydration.
  const initial = useContext(Initial);
  const [account, setAccount] = useState<AccountSummary>(initial ?? empty);
  const [loaded, setLoaded] = useState(Boolean(initial));
  const [projectId, setProjectId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => { if (cache) { setAccount(cache); setLoaded(true); } };
    sync();
    void load().then(sync);
    try { setProjectId(localStorage.getItem(PROJECT_KEY)); } catch { /* storage unavailable */ }
    const onProject = () => { try { setProjectId(localStorage.getItem(PROJECT_KEY)); } catch { /* */ } };
    window.addEventListener(EVENT, sync);
    window.addEventListener(`${EVENT}-project`, onProject);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener(`${EVENT}-project`, onProject); };
  }, []);

  const pickProject = useCallback((id: string) => {
    try { localStorage.setItem(PROJECT_KEY, id); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event(`${EVENT}-project`));
  }, []);

  const project: Project | null = account.projects.find((p) => p.id === projectId) ?? account.projects[0] ?? null;
  const plan = PLANS[account.plan];
  // The bar fills against the larger of the plan's monthly emails and what's on the account.
  const scale = Math.max(account.plan === "free" ? FREE_EMAILS : plan.emails, account.balance, 1);
  return { account, loaded, project, pickProject, plan, meter: Math.min(1, account.balance / scale) };
}
