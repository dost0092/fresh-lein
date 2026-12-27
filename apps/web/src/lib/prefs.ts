"use client";

import { useCallback } from "react";
import { WS_KEY } from "./accountSync";
import { useWorkspace } from "./workspace";

// Small choices about how the app behaves. They live in the synced workspace, so they follow
// the account to another computer. Alerts are the exception: each browser asks for its own.

export const GREETINGS = ["", "Hi", "Hello", "Dear"] as const;
export const SIGNOFFS = ["", "Best", "Thanks", "Kind regards"] as const;
export const UNDO_SECONDS = [0, 5, 10, 20] as const;

export type Prefs = {
  /** Filled in for each new campaign. */
  pace: number;
  autopilot: boolean;
  /** Write an answer as soon as a reply is opened. */
  autoDraft: boolean;
  /** Empty leaves the draft as it was written. */
  greeting: (typeof GREETINGS)[number];
  signoff: (typeof SIGNOFFS)[number];
  signature: boolean;
  undoSeconds: number;
};

const DEFAULTS: Prefs = { pace: 30, autopilot: true, autoDraft: true, greeting: "", signoff: "", signature: true, undoSeconds: 5 };

/** Anything stored that isn't a real choice falls back to the default. */
function clean(p: Partial<Prefs> | undefined): Prefs {
  const v = { ...DEFAULTS, ...p };
  return {
    pace: Number.isFinite(v.pace) ? Math.min(100, Math.max(10, Math.round(v.pace / 5) * 5)) : DEFAULTS.pace,
    autopilot: v.autopilot !== false, autoDraft: v.autoDraft !== false, signature: v.signature !== false,
    greeting: GREETINGS.includes(v.greeting) ? v.greeting : "",
    signoff: SIGNOFFS.includes(v.signoff) ? v.signoff : "",
    undoSeconds: (UNDO_SECONDS as readonly number[]).includes(v.undoSeconds) ? v.undoSeconds : DEFAULTS.undoSeconds,
  };
}

/** For code that needs the answer now, outside a render. */
export function readPrefs(): Prefs {
  try { return clean(JSON.parse(localStorage.getItem(WS_KEY) || "null")?.prefs); } catch { return DEFAULTS; }
}

export function usePrefs() {
  const { prefs: stored, patchPrefs, ready } = useWorkspace();
  const set = useCallback((patch: Partial<Prefs>) => patchPrefs(patch), [patchPrefs]);
  return { prefs: clean(stored), set, ready };
}

/** The draft already closes with "Best," so the signature goes right under it. */
export const endsWithSignoff = (text: string) => BYE.test(text.trim().split("\n").at(-1)?.trim() ?? "");

const HELLO = /^(?:hi|hello|hey|dear)\b/i;
const BYE = /^(?:best|best regards|kind regards|regards|warm regards|thanks|many thanks|thank you|cheers|sincerely)[,.!]?$/i;

/**
 * Puts your greeting and sign-off on a drafted reply. An answer in another language is left
 * alone: an English "Best" under a Spanish email is worse than none.
 */
export function inYourWords(draft: string, { greeting, signoff }: Pick<Prefs, "greeting" | "signoff">, name: string, signed: boolean): string {
  const text = draft.trim();
  if (!HELLO.test(text)) return text;
  const lines = (greeting ? text.replace(HELLO, greeting) : text).split("\n");
  // A sign-off needs a name under it, from the signature or from the profile.
  if (!signoff || (!signed && !name.trim())) return lines.join("\n");
  const first = name.trim().split(/\s+/)[0]?.toLowerCase();
  const full = name.trim().toLowerCase();
  const last = lines.at(-1)!.trim().toLowerCase();
  const own = first && (last === first || last === full) ? lines.pop()!.trim() : "";
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  if (BYE.test(lines.at(-1)?.trim() ?? "")) lines.pop();
  while (lines.length && !lines.at(-1)!.trim()) lines.pop();
  // The signature under the reply already carries the name.
  return `${lines.join("\n")}\n\n${signoff},${signed ? "" : `\n${own || name.trim().split(/\s+/)[0]}`}`;
}
