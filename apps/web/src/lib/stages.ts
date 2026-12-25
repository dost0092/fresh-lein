import type { Goal, Reply } from "./types";

// The one list of pipeline stages. The inbox, the pipeline and the campaign page all read it, so a
// person is never "Hot" on one screen and "Interested" on the next. The two late stages take their
// names from what the campaign is for: a demo, a viewing or due diligence.

export type Stage = "replied" | "interested" | "call" | "diligence" | "won" | "passed";
export type Kind = "sales" | "raise" | "property";
export const STAGES: Stage[] = ["replied", "interested", "call", "diligence", "won", "passed"];

/** What the sending account calls each stage. Shown to nobody. */
export const STATUS_OF: Record<Stage, string | null> = { won: "Won", diligence: "Demo", call: "Call booked", interested: "Hot", replied: null, passed: "Lost" };

const LATE: Record<Kind, [string, string]> = { sales: ["Demo", "Won"], raise: ["Due diligence", "Committed"], property: ["Viewing", "Offer made"] };
export function stageLabel(stage: Stage, kind: Kind) {
  if (stage === "diligence") return LATE[kind][0];
  if (stage === "won") return LATE[kind][1];
  return ({ replied: "Replied", interested: "Interested", call: "Call booked", passed: "Passed" } as const)[stage];
}

/** A stage's name over people from several kinds of campaign: "Demo / Due diligence". */
export const stageNames = (stage: Stage, kinds: Kind[]) => [...new Set(kinds.map((k) => stageLabel(stage, k)))].join(" / ");

export const kindOf = (goal: Goal | undefined, vertical?: string): Kind =>
  goal === "investors" ? "raise" : vertical === "real_estate" ? "property" : vertical === "fundraising" && !goal ? "raise" : "sales";

export function stageOf(r: Pick<Reply, "leadStatus" | "sentiment">): Stage {
  const st = (r.leadStatus ?? "").toLowerCase();
  if (st === "won") return "won";
  if (st === "demo") return "diligence";
  if (st === "call booked") return "call";
  if (st === "lost" || st === "unqualified") return "passed";
  if (st === "hot" || r.sentiment === "interested") return "interested";
  return r.sentiment === "unsubscribe" || r.sentiment === "not_now" ? "passed" : "replied";
}
