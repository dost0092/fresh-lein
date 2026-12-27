"use client";

// Browser-side workspace state until accounts are connected:
// plan, campaigns launched from this browser, and usage.
import { useCallback, useEffect, useState } from "react";
import { WS_EVENT, WS_KEY, pullAccount, pushWorkspace } from "./accountSync";
import type { PlanId } from "./plans";
import type { Prefs } from "./prefs";
import type { Board, Campaign, Deal, Person, Proposal } from "./types";

export type LocalCampaign = Campaign & {
  proposal: Proposal;
  volume: number;
  sending: number;
  locked: number;
  demo: boolean;
  people: Person[];
};

type State = {
  plan: PlanId;
  campaigns: LocalCampaign[];
  emailsUsed: number;
  onboarded: boolean;
  boards: Board[];
  /** How the app behaves for this person: see lib/prefs. */
  prefs?: Partial<Prefs>;
  /** Latest Deal Room link the user generated; wrapped into every campaign. */
  room?: { url: string; issuedAt: string; sources: string[] };
};

const KEY = WS_KEY;
const EVENT = WS_EVENT;
const initial: State = { plan: "free", campaigns: [], emailsUsed: 0, onboarded: false, boards: [] };

function read(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...initial, ...JSON.parse(raw) } : initial;
  } catch {
    return initial;
  }
}

function write(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(EVENT));
  pushWorkspace(s);
}

export function useWorkspace() {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setState(read());
    sync();
    setReady(true);
    void pullAccount();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);

  const update = useCallback((fn: (s: State) => State) => write(fn(read())), []);
  const patchPrefs = useCallback((patch: Partial<Prefs>) => update((s) => ({ ...s, prefs: { ...s.prefs, ...patch } })), [update]);

  return {
    ...state,
    ready,
    patchPrefs,
    setPlan: (plan: PlanId) => update((s) => ({ ...s, plan })),
    setOnboarded: () => update((s) => ({ ...s, onboarded: true })),
    addCampaign: (c: LocalCampaign) => update((s) => ({ ...s, campaigns: [c, ...s.campaigns], emailsUsed: s.emailsUsed + (c.demo ? 0 : c.sending) })),
    patchCampaign: (id: string, patch: Partial<LocalCampaign>) =>
      update((s) => ({ ...s, campaigns: s.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    addBoard: (b: Board) => update((s) => ({ ...s, onboarded: true, boards: [b, ...s.boards.filter((x) => x.id !== b.id)] })),
    patchBoard: (id: string, patch: Partial<Board>) =>
      update((s) => ({ ...s, boards: s.boards.map((b) => (b.id === id ? { ...b, ...patch } : b)) })),
    patchDeal: (boardId: string, dealId: string, patch: Partial<Deal>) =>
      update((s) => ({
        ...s,
        boards: s.boards.map((b) => (b.id !== boardId ? b : { ...b, deals: b.deals.map((d) => (d.id === dealId ? { ...d, ...patch } : d)) })),
      })),
    removeBoard: (id: string) => update((s) => ({ ...s, boards: s.boards.filter((b) => b.id !== id) })),
    setRoom: (room: State["room"]) => update((s) => ({ ...s, room })),
    reset: () => write(initial),
  };
}
