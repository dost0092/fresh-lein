import "server-only";

import { currentUser, supabaseAdmin } from "./supabase/server";
import type { CampaignStatus, Proposal } from "./types";

// What the signed-in account owns. All campaigns run on one sending account, so every
// list the provider returns is filtered to the caller's own campaigns here. Without
// accounts connected there is a single workspace (the operator's) and nothing is filtered.

export type Owner = { userId: string; campaignIds: Set<string> } | null;

/** The caller's campaign ids, or null when accounts aren't connected (no filtering). */
export async function owner(): Promise<Owner | "signed-out"> {
  const { db, user } = await currentUser();
  if (!db) return null;
  if (!user) return "signed-out";
  const { data } = await db.from("campaigns").select("provider_campaign_id").eq("owner_id", user.id).not("provider_campaign_id", "is", null);
  return { userId: user.id, campaignIds: new Set((data ?? []).map((r) => String(r.provider_campaign_id))) };
}

/** Keep only rows belonging to the caller. */
export function mine<T>(o: Owner, rows: T[], campaignOf: (row: T) => string | number | null | undefined): T[] {
  if (!o) return rows;
  return rows.filter((r) => { const id = campaignOf(r); return id != null && o.campaignIds.has(String(id)); });
}

export const owns = (o: Owner, campaignId: string) => !o || o.campaignIds.has(String(campaignId));

/** Standard response for signed-out callers and campaigns that belong to someone else. */
export const denied = (why: "signed-out" | "not-yours") =>
  Response.json({ error: why === "signed-out" ? "Sign in to continue." : "That campaign isn't in your workspace." }, { status: why === "signed-out" ? 401 : 404 });

/** Saves a launched campaign under the caller's project. Written by the server, not the browser. */
export async function recordCampaign(ownerId: string, p: Proposal, launched: { campaignId: string; pace: number }, projectId: string | null, autopilot: boolean) {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data, error } = await db.from("campaigns").insert({
    owner_id: ownerId, project_id: projectId, name: p.name, goal: p.goal, proposal: p, status: "launching",
    provider_campaign_id: launched.campaignId, volume: 0, daily_budget_usd: p.dailyBudgetUsd, daily_pace: launched.pace,
    autopilot, demo: false, approved_at: new Date().toISOString(),
  }).select("id").single();
  if (error) {
    // A retried launch got the same campaign back from the provider: keep the first record.
    if (error.code === "23505") {
      const { data: had } = await db.from("campaigns").select("id").eq("owner_id", ownerId).eq("provider_campaign_id", launched.campaignId).maybeSingle();
      if (had) return String(had.id);
    }
    throw error;
  }
  return String(data.id);
}

/**
 * The operator runs the sending account (balance, mailboxes, sender name). Without accounts
 * connected that's whoever runs this deployment; with them, emails in FRESHLIEN_ADMIN_EMAILS.
 */
export async function isOperator(): Promise<boolean> {
  const { db, user } = await currentUser();
  if (!db) return true;
  const admins = (process.env.FRESHLIEN_ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  return Boolean(user?.email && admins.includes(user.email.toLowerCase()));
}

export async function recordStatus(campaignId: string, status: CampaignStatus | "archived", ownerId?: string) {
  const db = supabaseAdmin();
  if (!db || !ownerId) return;
  await db.from("campaigns").update({ status, ...(status === "active" ? { stop_reason: null } : {}) }).eq("owner_id", ownerId).eq("provider_campaign_id", campaignId);
}
