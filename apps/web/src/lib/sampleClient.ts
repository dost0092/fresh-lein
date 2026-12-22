"use client";

import { sampleResponse } from "./sample";

const KEY = "fl:sample";
export const SAMPLE_EVENT = "fl-sample";
/** Fires after a campaign is paused, resumed, approved or archived, so the top bar never shows an old state. */
export const CAMPAIGNS_EVENT = "fl-campaigns";

let allowed = false;
/** The sample is for admins, to present FreshLien. Everyone else only ever sees their own data. */
export function allowSample(yes: boolean) { allowed = yes; }
export const sampleAllowed = () => allowed;

/** For an admin with an empty account the sample shows until they hide it. */
export function sampleHidden() {
  if (!allowed) return true;
  try { return localStorage.getItem(KEY) === "off"; } catch { return false; }
}
export function setSampleHidden(hidden: boolean) {
  try { if (hidden) localStorage.setItem(KEY, "off"); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(SAMPLE_EVENT));
}

/** fetch() for the workspace. Anything about a sample record is answered here and never sent. */
export async function workspaceFetch(url: string, init?: RequestInit): Promise<Response> {
  const local = allowed ? sampleResponse(url, init) : undefined;
  if (local !== undefined) return Response.json(local);
  const res = await fetch(url, init);
  if (res.ok && init?.method === "POST" && url.startsWith("/api/campaigns")) window.dispatchEvent(new Event(CAMPAIGNS_EVENT));
  return res;
}

let real: Promise<boolean> | null = null;
/** True only when the server confirms there are no campaigns. An error or a sign-out is not "empty". */
export function accountIsEmpty(fresh = false): Promise<boolean> {
  if (fresh || !real) {
    real = fetch("/api/campaigns", { cache: "no-store" })
      .then(async (r) => r.ok && ((await r.json()) as { data?: unknown[] }).data?.length === 0)
      .catch(() => false);
  }
  return real;
}
export function rememberEmpty(empty: boolean) { real = Promise.resolve(empty); }
