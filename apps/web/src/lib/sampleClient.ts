"use client";

import { sampleResponse } from "./sample";

const KEY = "fl:sample";
export const SAMPLE_EVENT = "fl-sample";

/** The sample shows for empty accounts until someone hides it. */
export function sampleHidden() {
  try { return localStorage.getItem(KEY) === "off"; } catch { return false; }
}
export function setSampleHidden(hidden: boolean) {
  try { if (hidden) localStorage.setItem(KEY, "off"); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  window.dispatchEvent(new Event(SAMPLE_EVENT));
}

/** fetch() for the workspace. Anything about a sample record is answered here and never sent. */
export async function workspaceFetch(url: string, init?: RequestInit): Promise<Response> {
  const local = sampleResponse(url, init);
  return local === undefined ? fetch(url, init) : Response.json(local);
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
