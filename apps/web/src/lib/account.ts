import "server-only";

import { currentUser } from "./supabase/server";
import type { CampaignStatus, Proposal } from "./types";

// What the signed-in account owns. All campaigns run on one sending account, so every
// list the provider returns is filtered to the caller's own campaigns here. Without
// accounts connected there is a single workspace and nothing is filtered.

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

/** Demo campaigns never touch the sending account, so they're always the caller's own. */
export const owns = (o: Owner, campaignId: string) => !o || campaignId.startsWith("demo-") || o.campaignIds.has(String(campaignId));

/** Standard response for signed-out callers and campaigns that belong to someone else. */
export const denied = (why: "signed-out" | "not-yours") =>
  Response.json({ error: why === "signed-out" ? "Sign in to continue." : "That campaign isn't in your workspace." }, { status: why === "signed-out" ? 401 : 404 });

export async function recordCampaign(p: Proposal, launched: { campaignId: string; sending: number; demo: boolean }) {
  const { db, user } = await currentUser();
  if (!db || !user) return;
  await db.from("campaigns").insert({
    owner_id: user.id, name: p.name, goal: p.goal, proposal: p, status: launched.demo ? "active" : "launching",
    provider_campaign_id: launched.demo ? null : launched.campaignId, volume: launched.sending, daily_budget_usd: p.dailyBudgetUsd,
    demo: launched.demo, approved_at: new Date().toISOString(),
  });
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

export async function recordStatus(campaignId: string, status: CampaignStatus | "archived") {
  const { db, user } = await currentUser();
  if (!db || !user) return;
  await db.from("campaigns").update({ status }).eq("owner_id", user.id).eq("provider_campaign_id", campaignId);
}
