"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Reply } from "@/lib/types";
import { useSourced } from "./ui";

const KEY = "fl-reply-alerts";
const EVENT = "fl-reply-alerts";
const EVERY = 3 * 60_000;

export const needsAnswer = (r: Reply) => r.needsReply && !r.locked && !["unsubscribe", "not_now"].includes(r.sentiment);

const ANSWERED = "fl-answered";
/** The inbox says so the moment you answer, so the count in the sidebar and the tab drops with it. */
export const markAnswered = (id: string, answered = true) => window.dispatchEvent(new CustomEvent(ANSWERED, { detail: { id, answered } }));

export type AlertState = "off" | "on" | "blocked" | "unsupported";
function alertState(): AlertState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  try { return Notification.permission === "granted" && localStorage.getItem(KEY) === "on" ? "on" : "off"; } catch { return "off"; }
}

function show(title: string, body: string, tag: string, open?: () => void) {
  try {
    const n = new Notification(title, { body, tag, icon: "/icon.svg" });
    n.onclick = () => { window.focus(); open?.(); n.close(); };
    return true;
  } catch { return false; /* phones only allow this from an installed app */ }
}

/** Desktop alerts are a choice for this browser, so they are kept here and not in the account. */
export function useAlerts() {
  const [state, setState] = useState<AlertState>("off");
  useEffect(() => {
    const sync = () => setState(alertState());
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const change = useCallback(async (on: boolean) => {
    if (on && Notification.permission === "default") await Notification.requestPermission();
    const ok = on && Notification.permission === "granted" && show("Alerts are on", "You’ll see one like this when someone replies.", "fl-test");
    try { localStorage.setItem(KEY, ok ? "on" : "off"); } catch { /* storage unavailable */ }
    window.dispatchEvent(new Event(EVENT));
    return ok;
  }, []);
  return { state, change };
}

/** One read of the inbox for the whole frame: the count in the sidebar, the tab title and the alerts. */
export function useReplies() {
  const router = useRouter();
  const { data, demo, reload } = useSourced<Reply[]>("/api/inbox");
  const { state } = useAlerts();
  const known = useRef<Set<string> | null>(null);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  const waiting = (Array.isArray(data) ? data : []).filter((r) => needsAnswer(r) && !answered.has(r.id));

  useEffect(() => {
    const on = (e: Event) => {
      const { id, answered: yes } = (e as CustomEvent<{ id: string; answered: boolean }>).detail;
      setAnswered((had) => { const next = new Set(had); if (yes) next.add(id); else next.delete(id); return next; });
    };
    window.addEventListener(ANSWERED, on);
    return () => window.removeEventListener(ANSWERED, on);
  }, []);

  useEffect(() => {
    if (state !== "on") return;
    const timer = setInterval(() => void reload(), EVERY);
    return () => clearInterval(timer);
  }, [state, reload]);

  useEffect(() => {
    if (!Array.isArray(data) || demo) return;
    const key = (r: Reply) => `${r.id}:${r.receivedAt}`;
    const seen = known.current;
    known.current = new Set(data.map(key));
    // The first read is what was already there.
    if (!seen) return;
    const again = data.filter((r) => needsAnswer(r) && !seen.has(key(r))).map((r) => r.id);
    if (again.length) setAnswered((had) => new Set([...had].filter((id) => !again.includes(id))));
    if (state !== "on") return;
    for (const r of data.filter((r) => needsAnswer(r) && !seen.has(key(r))).slice(0, 3)) {
      show(`${r.name}${r.company ? `, ${r.company}` : ""}`, r.snippet || "Sent you a reply.", r.id, () => router.push(`/app/inbox?id=${encodeURIComponent(r.id)}`));
    }
  }, [data, demo, state, router]);

  return waiting.length;
}
