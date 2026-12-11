import type { CampaignStatus } from "./types";

/** Provider lifecycle → FreshLien status. `review` = people found, waiting for approval. */
export function toStatus(raw: string, reason?: string | null): CampaignStatus {
  const s = raw.toLowerCase();
  if (s === "review") return "review";
  if (s === "outreach" || s === "sending") return "active";
  // Listening = nothing going out right now: paused by someone, or every lead has been written to.
  if (s === "listening") return /pause/.test(String(reason ?? "")) ? "paused" : "active";
  if (s === "budget_paused" || s === "card_paused") return "paused";
  if (s === "discovery" || s === "starting" || s === "searching") return "launching";
  if (s === "error" || s === "launch_failed") return "failed";
  if (s === "archived" || s === "stopped") return "stopped";
  if (s === "paused") return "paused";
  return "draft";
}
