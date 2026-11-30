import type { Board, DealState, IntakeResult } from "@/lib/types";

/** The only colours on the canvas, and what each one means. */
export const STATE: Record<DealState, { label: string; tone: "ok" | "warn" | "danger" | "none" }> = {
  found: { label: "Found", tone: "none" },
  approval: { label: "Needs approval", tone: "warn" },
  dispatched: { label: "Dispatched", tone: "ok" },
  replied: { label: "Replied", tone: "ok" },
  locked: { label: "Locked · plan limit", tone: "none" },
  bounced: { label: "Bounced", tone: "danger" },
};

export const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

export function boardFromIntake(r: IntakeResult): Board {
  const id = `b-${Date.now().toString(36)}`;
  return {
    id,
    createdAt: new Date().toISOString(),
    asset: r.asset,
    proposal: r.proposal,
    matched: r.proposal.estimatedContacts || r.people.length,
    radar: r.radar,
    deals: r.people.map((person, i) => ({ id: `${id}-${i}`, person, state: "found" })),
    demo: r.demo,
  };
}

export const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

/** Body words, minus the "Verified numbers: <link>" line, which doesn't count toward 50. */
export const draftWords = (body: string) => words(body.replace(/^Verified numbers:.*$/m, ""));

export function fmtDate(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toISOString().slice(0, 10);
}
