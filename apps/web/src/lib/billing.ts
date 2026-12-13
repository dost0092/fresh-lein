import "server-only";

import { isAdminEmail } from "./access";
import { toStatus } from "./providerStatus";
import { replyCard } from "./replyCard";
import { explee, hasExplee } from "./explee";
import { COST_PER_EMAIL, FREE_REPLIES, isPlan } from "./plans";
import { supabaseAdmin } from "./supabase/server";
import { hasSupabase } from "./supabase/config";
import type { AccountSummary, Project, Reply } from "./types";

// Credits, usage and reply access. Every number a customer is charged comes from here,
// and every write goes through the service role so the browser can't change it.
//
// How the money stays safe on one shared sending account:
// 1. A campaign's daily budget at the provider never exceeds what the owner has left.
// 2. Each sync bills the emails the provider reports as sent (idempotent, see bill_campaign).
// 3. When the balance reaches zero, the owner's campaigns are stopped and resume on payment.

const LIVE = ["launching", "review", "active"];
const SYNC_EVERY_MS = 90_000;

type ProfileRow = {
  id: string; email: string; name: string; plan: string; paid_ever: boolean; email_balance: number;
  plan_renews_at: string | null; daily_pace: number;
};

export const billingReady = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);

function toProject(r: Record<string, unknown>): Project {
  return {
    id: String(r.id), name: String(r.name ?? ""), website: String(r.website ?? ""), summary: String(r.summary ?? ""),
    offer: String(r.offer ?? ""), goal: (r.goal as Project["goal"]) ?? "customers", vertical: (r.vertical as Project["vertical"]) ?? "sales",
    senderName: String(r.sender_name ?? ""), createdAt: String(r.created_at ?? ""),
  };
}

export async function listProjects(ownerId: string): Promise<Project[]> {
  const db = supabaseAdmin();
  if (!db) return [];
  const { data } = await db.from("projects").select("*").eq("owner_id", ownerId).eq("archived", false).order("created_at", { ascending: false });
  return (data ?? []).map(toProject);
}

async function profileRow(ownerId: string): Promise<ProfileRow | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const { data } = await db.from("profiles").select("id, email, name, plan, paid_ever, email_balance, plan_renews_at, daily_pace").eq("id", ownerId).maybeSingle();
  return (data as ProfileRow | null) ?? null;
}

export async function accountSummary(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> } | null): Promise<AccountSummary> {
  const meta = user?.user_metadata ?? {};
  const avatar = typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : undefined;
  const metaName = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "";
  const ready = { sending: hasExplee(), accounts: hasSupabase && Boolean(supabaseAdmin()), billing: billingReady() };
  const empty: AccountSummary = {
    signedIn: Boolean(user), operator: isAdminEmail(user?.email), email: user?.email ?? "", name: metaName, avatar, plan: "free", paid: false, balance: 0, sentThisMonth: 0,
    freeRepliesLeft: FREE_REPLIES, renewsAt: null, projects: [], ready,
  };
  const db = supabaseAdmin();
  if (!user || !db) return empty;

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const [p, projects, sent, opened] = await Promise.all([
    profileRow(user.id),
    listProjects(user.id),
    db.from("credit_ledger").select("delta").eq("owner_id", user.id).eq("reason", "send").gte("created_at", monthStart.toISOString()),
    db.from("replies").select("id", { count: "exact", head: true }).eq("owner_id", user.id).eq("unlocked", true),
  ]);
  if (!p) return { ...empty, projects };
  const paid = Boolean(p.paid_ever);
  return {
    signedIn: true,
    operator: isAdminEmail(user.email),
    email: p.email || user.email || "",
    name: p.name || metaName,
    avatar,
    plan: isPlan(p.plan) ? p.plan : "free",
    paid,
    balance: Math.max(0, p.email_balance),
    sentThisMonth: (sent.data ?? []).reduce((n, r) => n - Number(r.delta), 0),
    freeRepliesLeft: paid ? Infinity : Math.max(0, FREE_REPLIES - (opened.count ?? 0)),
    renewsAt: p.plan_renews_at,
    projects,
    ready,
  };
}

/** Emails the owner can still send. */
export async function balanceOf(ownerId: string): Promise<number> {
  return Math.max(0, (await profileRow(ownerId))?.email_balance ?? 0);
}

/** The provider's daily budget for a pace, never more than the emails left. Provider minimum is $1. */
export function dailyBudgetUsd(pace: number, emailsLeft: number): number {
  const emails = Math.max(0, Math.min(pace, emailsLeft));
  return Math.max(1, Math.ceil(emails * COST_PER_EMAIL));
}

/**
 * Bills what the owner's live campaigns have sent, then stops them if the balance ran out,
 * or trims their daily budget to what's left. Cheap to call often: throttled per campaign.
 */
export async function syncUsage(ownerId: string, force = false): Promise<{ balance: number; stopped: number }> {
  const db = supabaseAdmin();
  if (!db || !hasExplee()) return { balance: 0, stopped: 0 };
  const { data: rows } = await db.from("campaigns")
    .select("id, provider_campaign_id, status, daily_pace, synced_at, autopilot")
    .eq("owner_id", ownerId).in("status", LIVE).not("provider_campaign_id", "is", null);
  const live = rows ?? [];
  const due = live.filter((c) => force || !c.synced_at || Date.now() - new Date(c.synced_at).getTime() > SYNC_EVERY_MS);

  await Promise.all(due.map(async (c) => {
    const a = await explee.campaignAnalytics(c.provider_campaign_id).catch(() => null);
    if (!a) return;
    await db.rpc("bill_campaign", { p_campaign: c.id, p_sent: a.emails_sent ?? 0, p_replies: a.total_replies ?? 0, p_hot: a.hot_leads ?? 0 });
    const raw = String(a.status ?? "").toLowerCase();
    // Created but never started (the start at launch was refused or interrupted): start it now.
    if (raw === "discovery") {
      await explee.startCampaign(c.provider_campaign_id).catch((e) => console.error("[sync] start retry failed", c.id, e));
      return;
    }
    let status: string | null = toStatus(raw, a.status_reason);
    if (status === "draft") status = null;
    // A campaign the owner paused stays paused here even while the provider finishes a batch.
    if (c.status === "paused" && status === "active") status = null;
    // Autopilot: the owner approved the plan once at launch, so the found list goes out without a second click.
    if (status === "review" && c.autopilot) {
      const ok = await explee.approveCampaign(c.provider_campaign_id).then(() => true).catch((e) => { console.error("[autopilot] approve failed", c.id, e); return false; });
      if (ok) status = "active";
    }
    if (status && status !== c.status) await db.from("campaigns").update({ status }).eq("id", c.id);
  }));

  const balance = await balanceOf(ownerId);
  // Campaigns waiting to resume after a top-up whose restart didn't take the first time.
  if (balance > 0 && force) await resumeAfterPayment(ownerId).catch((e) => console.error("[sync] resume retry failed", ownerId, e));
  if (balance <= 0 && live.length) {
    await Promise.all(live.map(async (c) => {
      await explee.stopCampaign(c.provider_campaign_id).catch((e) => console.error("[billing] stop failed", c.id, e));
      await db.from("campaigns").update({ status: "paused", stop_reason: "out_of_emails" }).eq("id", c.id);
    }));
    return { balance, stopped: live.length };
  }
  if (due.length) {
    // Split what's left across live campaigns so together they can't outspend the balance in a day.
    const share = Math.floor(balance / Math.max(1, live.length));
    await Promise.all(due.map((c) => explee.setCampaignBudget(c.provider_campaign_id, dailyBudgetUsd(c.daily_pace ?? 40, share)).catch(() => {})));
  }
  return { balance, stopped: 0 };
}

/** After a payment: campaigns that stopped for lack of emails start again. Paused-by-user stay paused. */
export async function resumeAfterPayment(ownerId: string) {
  const db = supabaseAdmin();
  if (!db) return;
  const { data } = await db.from("campaigns").select("id, provider_campaign_id, daily_pace").eq("owner_id", ownerId).eq("stop_reason", "out_of_emails");
  if (!data?.length) return;
  const balance = await balanceOf(ownerId);
  if (balance <= 0) return;
  for (const c of data) {
    if (hasExplee() && c.provider_campaign_id) {
      await explee.setCampaignBudget(c.provider_campaign_id, dailyBudgetUsd(c.daily_pace ?? 40, balance)).catch(() => {});
      const ok = await explee.startCampaign(c.provider_campaign_id).then(() => true).catch((e) => { console.error("[billing] resume failed", c.id, e); return false; });
      // Only call it running once the provider took the start. Otherwise the stop reason stays,
      // which is the intent to resume: the next sync tries again instead of showing a false "Running".
      if (!ok) continue;
    }
    await db.from("campaigns").update({ status: "active", stop_reason: null }).eq("id", c.id);
  }
}

/** Adds emails to an account. `ref` makes it safe to call twice for one payment. */
export async function grantEmails(ownerId: string, emails: number, reason: "plan" | "topup" | "refund" | "adjust", ref: string, amountCents = 0) {
  const db = supabaseAdmin();
  if (!db) throw new Error("Database not connected.");
  const { error } = await db.from("credit_ledger").insert({ owner_id: ownerId, delta: emails, reason, ref, amount_cents: amountCents });
  if (error && !/duplicate/i.test(error.message)) throw error;
  return !error;
}

// ── Reply access ────────────────────────────────────────────

const intentLabel: Record<Reply["sentiment"], string> = {
  interested: "Interested, wants to talk",
  question: "Asked a question",
  not_now: "Said not right now",
  unsubscribe: "Asked not to be contacted",
  other: "Replied",
};

/** Says what a reply is about without saying who sent it. */
function teaserOf(r: Reply): string {
  const words = r.body.trim().split(/\s+/).filter(Boolean).length;
  const asks = /deck|pitch|materials|one.?pager/i.test(r.body) ? "Asked for the deck"
    : /call|meet|chat|calendar|time|slot/i.test(r.body) ? "Suggested a call"
    : /price|cost|terms|valuation|commission|yield/i.test(r.body) ? "Asked about numbers"
    : intentLabel[r.sentiment];
  return `${asks} · ${words} words`;
}

const redact = (r: Reply): Reply => ({
  ...r,
  name: "Locked reply",
  title: undefined,
  company: undefined,
  email: undefined,
  personId: "",
  snippet: "",
  body: "",
  subject: r.subject,
  messages: (r.messages ?? []).filter((m) => m.direction === "sent"),
  locked: true,
  teaser: teaserOf(r),
  card: replyCard(r),
});

/**
 * Records every reply the owner has, opens the first two on a free account (interested
 * people first, never an opt-out) and returns the list with locked replies stripped.
 */
export async function withReplyAccess(ownerId: string, replies: Reply[]): Promise<Reply[]> {
  const db = supabaseAdmin();
  if (!db || !replies.length) return replies;
  const p = await profileRow(ownerId);
  if (!p) return replies;

  const { data: camps } = await db.from("campaigns").select("id, provider_campaign_id").eq("owner_id", ownerId).not("provider_campaign_id", "is", null);
  const byProvider = new Map((camps ?? []).map((c) => [String(c.provider_campaign_id), String(c.id)]));
  await db.from("replies").upsert(replies.map((r) => ({
    owner_id: ownerId, campaign_id: byProvider.get(r.campaignId) ?? null, provider_campaign_id: r.campaignId,
    provider_person_id: r.personId, sentiment: r.sentiment, received_at: r.receivedAt,
  })), { onConflict: "provider_campaign_id,provider_person_id", ignoreDuplicates: true });

  if (p.paid_ever) return replies;

  const { data: open } = await db.from("replies").select("provider_campaign_id, provider_person_id").eq("owner_id", ownerId).eq("unlocked", true);
  const key = (c: string, pid: string) => `${c}:${pid}`;
  const unlocked = new Set((open ?? []).map((r) => key(String(r.provider_campaign_id), String(r.provider_person_id))));
  const room = FREE_REPLIES - unlocked.size;
  if (room > 0) {
    const rank = (r: Reply) => (r.sentiment === "interested" ? 0 : r.sentiment === "question" ? 1 : r.sentiment === "other" ? 2 : 3);
    const pick = replies
      .filter((r) => !unlocked.has(key(r.campaignId, r.personId)) && r.sentiment !== "unsubscribe")
      .sort((a, b) => rank(a) - rank(b) || a.receivedAt.localeCompare(b.receivedAt))
      .slice(0, room);
    for (const r of pick) {
      await db.from("replies").update({ unlocked: true }).eq("provider_campaign_id", r.campaignId).eq("provider_person_id", r.personId);
      unlocked.add(key(r.campaignId, r.personId));
    }
  }
  return replies.map((r) => (unlocked.has(key(r.campaignId, r.personId)) ? r : redact(r)));
}

/** True when the owner may read or answer this person's thread. */
export async function canOpenReply(ownerId: string, campaignId: string, personId: string): Promise<boolean> {
  const db = supabaseAdmin();
  if (!db) return true;
  const p = await profileRow(ownerId);
  if (!p || p.paid_ever) return true;
  const { data } = await db.from("replies").select("unlocked").eq("provider_campaign_id", campaignId).eq("provider_person_id", personId).maybeSingle();
  return Boolean(data?.unlocked);
}

/** Replies the owner may read, as "campaign:person" keys; null when every reply is open (paid). */
export async function openReplyKeys(ownerId: string): Promise<Set<string> | null> {
  const db = supabaseAdmin();
  if (!db) return null;
  const p = await profileRow(ownerId);
  if (!p || p.paid_ever) return null;
  const { data } = await db.from("replies").select("provider_campaign_id, provider_person_id").eq("owner_id", ownerId).eq("unlocked", true);
  return new Set((data ?? []).map((r) => `${r.provider_campaign_id}:${r.provider_person_id}`));
}
