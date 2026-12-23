// The brief a client is preparing. Kept in this browser as they type, so a refresh or a closed tab
// loses nothing, and cleared when it is sent or they sign out.

export type BriefDraft = {
  goal: string; website: string; market: string; stage: string;
  company: string; audience: string; problem: string; offer: string; sender: string;
  subject: string; body: string; followUps: { day: number; body: string }[];
  titles: string[]; query: string; text: string; pace: number; autopilot: boolean;
};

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
    return v?.owner === owner && typeof v.draft?.offer === "string" && Array.isArray(v.draft.followUps) ? v.draft : null;
  } catch { return null; }
}
