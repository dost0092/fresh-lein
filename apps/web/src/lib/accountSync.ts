"use client";

import { DRAFT_KEY } from "./briefDraft";
import { hasSupabase } from "./supabase/config";

// Keeps the browser copy of the workspace and profile in step with the signed-in account.
// The browser stays the fast, offline-friendly copy; the account is the source of truth
// across devices. Without accounts connected nothing here runs.

export const WS_KEY = "fl-workspace.v2";
export const WS_EVENT = "fl-workspace";
export const PROFILE_KEY = "freshlien.profile.v1";
export const PROFILE_EVENT = "fl-profile";
const OWNER_KEY = "freshlien.account.v1";

const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
const del = (k: string) => { try { localStorage.removeItem(k); } catch { /* storage unavailable */ } };

let pulled: Promise<void> | null = null;
let ready = false;

type Me = { user: { id: string; email?: string }; profile: Record<string, unknown> | null; state: Record<string, unknown> | null };

const filled = (o: Record<string, unknown> | null | undefined) =>
  Boolean(o && Object.values(o).some((v) => (typeof v === "string" ? v.trim() : Array.isArray(v) ? v.length : v && typeof v === "object")));

/** Once per page load: bring the account's copy down, or send this browser's copy up the first time. */
export function pullAccount(): Promise<void> {
  if (!hasSupabase || typeof window === "undefined") return Promise.resolve();
  pulled ??= (async () => {
    try {
      const r = await fetch("/api/me", { cache: "no-store" });
      if (r.status !== 200) return;
      const me = (await r.json()) as Me;
      const owner = get(OWNER_KEY);
      // Another account used this browser before: start clean instead of mixing workspaces.
      if (owner && owner !== me.user.id) { del(WS_KEY); del(PROFILE_KEY); }
      const firstTime = !owner;
      set(OWNER_KEY, me.user.id);

      const localWs = JSON.parse(get(WS_KEY) || "null") as Record<string, unknown> | null;
      if (filled(me.state)) set(WS_KEY, JSON.stringify({ ...(localWs ?? {}), ...me.state }));
      else if (firstTime && localWs) void send({ state: localWs });

      const localP = JSON.parse(get(PROFILE_KEY) || "null") as Record<string, unknown> | null;
      const serverP = me.profile ? Object.fromEntries(Object.entries(me.profile).filter(([, v]) => v !== "" && v != null)) : {};
      const merged = { ...(localP ?? {}), ...serverP, email: me.user.email ?? (localP?.email as string) ?? "" };
      set(PROFILE_KEY, JSON.stringify(merged));
      if (firstTime && localP && filled(localP)) void send({ profile: { ...localP, ...serverP } });

      window.dispatchEvent(new Event(WS_EVENT));
      window.dispatchEvent(new Event(PROFILE_EVENT));
    } catch { /* offline or signed out: the browser copy keeps working */ } finally {
      ready = true;
    }
  })();
  return pulled;
}

async function send(body: { state?: unknown; profile?: unknown }) {
  try { await fetch("/api/me", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch { /* retried on next change */ }
}

const timers: Record<string, ReturnType<typeof setTimeout> | undefined> = {};
function debounced(key: "state" | "profile", value: unknown) {
  if (!hasSupabase || !ready) return;
  clearTimeout(timers[key]);
  timers[key] = setTimeout(() => void send({ [key]: value }), 700);
}

export const pushWorkspace = (state: unknown) => debounced("state", state);
export const pushProfile = (profile: unknown) => debounced("profile", profile);

/** Forget this browser's copy on sign-out, so the next person starts clean. */
export function clearLocalAccount() {
  del(WS_KEY); del(PROFILE_KEY); del(OWNER_KEY); del(DRAFT_KEY);
}
