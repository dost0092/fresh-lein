import type { Facts } from "./facts";
import { sequence } from "./messages";
import { playbookFor, type OutreachGoal } from "./outreach";

// The brief a client is preparing. Kept in this browser as they type, so a refresh or a closed tab
// loses nothing, and cleared when it is sent or they sign out.

export type BriefDraft = Facts & {
  goal: string; website: string; market: string; stage: string;
  subject: string; body: string; followUps: { day: number; body: string }[];
  /** They changed the email by hand, so new facts no longer rewrite it. */
  own: boolean;
  /** From the scan: how to open and what to ask. */
  opening: string; ask: string;
  examples: string; avoid: string; signals: string[];
  query: string; text: string; pace: number; autopilot: boolean;
};

const BLANK: BriefDraft = {
  goal: "customers", website: "", market: "US", stage: "Seed", company: "", audience: "", titles: [], size: "", offer: "", amount: "", problem: "", proof: "", noProof: false, sender: "",
  subject: "", body: "", followUps: [], own: false, opening: "", ask: "", examples: "", avoid: "", signals: [], query: "", text: "", pace: 30, autopilot: true,
};

/** The email follows the facts until someone edits it. */
export function withMail(d: BriefDraft): BriefDraft {
  const [first, ...rest] = sequence(playbookFor(d.goal as OutreachGoal), { company: d.company, offer: d.offer, sender: d.sender, problem: d.problem, proof: d.proof, stage: d.stage, opening: d.opening, ask: d.ask });
  return { ...d, ...(d.own ? {} : { subject: first.subject, body: first.body }), followUps: rest.map((m) => ({ day: m.day, body: m.body })) };
}
export const newDraft = (d: Partial<BriefDraft>) => withMail({ ...BLANK, ...d });

export const DRAFT_KEY = "fl:brief-draft";

export function saveDraft(owner: string, draft: BriefDraft) {
  try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ owner, draft }));   return true; } catch { return false; }
}
export function clearDraft() {
  try { localStorage.removeItem(DRAFT_KEY); } catch { /* storage unavailable */ }
}
export function loadDraft(owner: string): BriefDraft | null {
  try {
    const v = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null") as { owner?: string; draft?: BriefDraft } | null;
    if (v?.owner !== owner || typeof v.draft?.offer !== "string" || !Array.isArray(v.draft.followUps)) return null;
    // One saved before these questions existed: what it had is kept, the rest is asked for.
    return { ...BLANK, ...v.draft, own: v.draft.own ?? true };
  } catch { return null; }
}
