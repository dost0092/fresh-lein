"use client";

import { useEffect, useSyncExternalStore } from "react";

// The name of the thing on screen (a campaign), for the top bar and the browser tab.
let now = { path: "", name: "" };
const subs = new Set<() => void>();
const none = { path: "", name: "" };
function put(next: typeof now) { now = next; subs.forEach((f) => f()); }

export function useNamePage(name: string | undefined) {
  useEffect(() => { if (name) put({ path: window.location.pathname, name }); }, [name]);
}
export function usePageName(path: string) {
  const v = useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => now, () => none);
  return v.path === path ? v.name : "";
}
