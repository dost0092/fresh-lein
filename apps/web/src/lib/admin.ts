import "server-only";

import { forgetAccess, isAdminEmail, statusOf, type Access } from "./access";
import { allUsers } from "./accessAdmin";
import { billingReady, grantEmails, resumeAfterPayment } from "./billing";
import { explee, hasExplee } from "./explee";
import { isPlan, PLANS, TOPUPS, type PlanId } from "./plans";
import { COLUMNS, launchRow, type Refusal, type Row } from "./queue";
import type { Intake } from "./setup";
import { supabaseAdmin } from "./supabase/server";

// The admin dashboard: every client and every campaign, and the few things only the team may change.
// Callers check isOperator() first; nothing here is reachable by a client.

/** A plan or email pack a client asked for while checkout is off. Kept on the account, server-side. */
export type PlanRequest = { kind: "plan" | "topup"; item: string; at: string };

export type AdminClient = {
  id: string; email: string; name: string; company: string; website: string; createdAt: string; lastSignIn: string | null;
  access: Access; admin: boolean; plan: PlanId; paid: boolean; balance: number; sent: number; campaigns: number; request: PlanRequest | null;
};
export type AdminCampaign = Row & { client: { id: string; email: string; name: string; balance: number } };
export type AdminBooking = { id: string; name: string; email: string; company: string | null; topic: string | null; starts_at: string; created_at: string };
export type AdminOverview = {
  clients: AdminClient[]; campaigns: AdminCampaign[]; bookings: AdminBooking[];
  connections: { sending: boolean; billing: boolean };
};

export async function adminOverview(): Promise<AdminOverview> {
  const db = supabaseAdmin();
  if (!db) throw new Error("Accounts aren't connected on this server.");
  const [users, profiles, campaigns, bookings] = await Promise.all([
    allUsers(),
    db.from("profiles").select("id, email, name, company, website, plan, paid_ever, email_balance").limit(1000),
    db.from("campaigns").select(COLUMNS).neq("status", "archived").neq("status", "draft").order("created_at", { ascending: false }).limit(1000),
    db.from("bookings").select("id, name, email, company, topic, starts_at, created_at").order("starts_at", { ascending: false }).limit(50),
  ]);
  const failed = profiles.error ?? campaigns.error;
  if (failed) throw new Error(failed.message);
  const prof = new Map((profiles.data ?? []).map((p) => [String(p.id), p]));
  const rows = (campaigns.data ?? []) as unknown as Row[];
  const clients = users.filter((u) => u.email).map((u): AdminClient => {
    const p = prof.get(u.id);
    const own = rows.filter((c) => c.owner_id === u.id);
    const meta = u.user_metadata ?? {};
    return {
      id: u.id, email: u.email!, name: String(p?.name || meta.full_name || meta.name || "").trim(), company: p?.company ?? "", website: p?.website ?? "",
      createdAt: u.created_at, lastSignIn: u.last_sign_in_at ?? null, access: statusOf(u), admin: isAdminEmail(u.email),
      plan: isPlan(p?.plan) ? p!.plan : "free", paid: Boolean(p?.paid_ever), balance: Math.max(0, p?.email_balance ?? 0),
      sent: own.reduce((n, c) => n + (c.emails_sent ?? 0), 0), campaigns: own.length,
      request: (u.app_metadata?.request as PlanRequest | undefined) ?? null,
    };
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const byId = new Map(clients.map((c) => [c.id, c]));
  return {
    clients,
    campaigns: rows.map((c) => {
      const o = byId.get(c.owner_id);
      return { ...c, client: { id: c.owner_id, email: o?.email ?? "Deleted account", name: o?.name ?? "", balance: o?.balance ?? 0 } };
    }),
    bookings: (bookings.data ?? []) as AdminBooking[],
    connections: { sending: hasExplee(), billing: billingReady() },
  };
}

type Done = { ok: true; message: string } | Refusal;
const whole = (v: unknown, max: number) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= max ? v : null);

const SETTABLE = ["proposed", "approved", "active", "paused", "stopped", "failed"];

export async function updateCampaign(id: string, patch: Record<string, unknown>): Promise<Done> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const { data } = await db.from("campaigns").select(`${COLUMNS}, emails_billed`).eq("id", id).maybeSingle();
  const row = data as unknown as (Row & { emails_billed: number }) | null;
  if (!row) return { error: "That campaign no longer exists.", status: 404 };
  if (row.status === "archived") return { error: "The client withdrew this campaign.", status: 409 };

  const set: Record<string, unknown> = {};
  const brief: Intake = { ...(row.brief ?? {}) };

  if (patch.providerId !== undefined) {
    const link = String(patch.providerId ?? "").trim();
    if (link && !/^[\w-]{1,64}$/.test(link)) return { error: "Paste only the campaign number, not the whole link.", status: 400 };
    if (link && hasExplee() && !(await explee.campaignAnalytics(link).catch(() => null))) return { error: `Explee has no campaign ${link} on this account.`, status: 400 };
    set.provider_campaign_id = link || null;
  }
  if (typeof patch.note === "string") {
    brief.note = patch.note.trim().slice(0, 1000);
    brief.noteAt = new Date().toISOString();
    set.brief = brief;
  }
  if (patch.dueAt !== undefined) {
    const due = Date.parse(String(patch.dueAt));
    if (!Number.isFinite(due)) return { error: "Pick a date.", status: 400 };
    brief.dueAt = new Date(due).toISOString();
    set.brief = brief;
  }
  if (patch.people !== undefined) {
    const people = whole(patch.people, 1_000_000);
    if (people === null) return { error: "Enter how many people were found as a whole number.", status: 400 };
    set.volume = people;
  }

  const provider = String(set.provider_campaign_id === undefined ? row.provider_campaign_id ?? "" : set.provider_campaign_id ?? "");
  const status = patch.status === undefined ? null : String(patch.status);
  if (status !== null) {
    if (!SETTABLE.includes(status)) return { error: "Unknown status.", status: 400 };
    // Linked and connected: the real campaign has to follow, or the client would see a false status.
    if (provider && hasExplee() && status !== row.status) {
      try {
        if (status === "active") await explee.startCampaign(provider);
        else if (row.status === "active" || row.status === "launching") await explee.stopCampaign(provider);
      } catch (e) {
        return { error: `Explee didn't accept the change: ${(e as Error).message}`, status: 502 };
      }
    }
    set.status = status;
    set.stop_reason = null;
    brief.ask = null;
    set.brief = brief;
  }

  // Numbers typed in by hand for a campaign that isn't synced. Sent emails are charged to the client.
  const numbers = [patch.sent, patch.replies, patch.hot].some((v) => v !== undefined);
  if (numbers) {
    if (provider && hasExplee()) return { error: "This campaign syncs on its own. Its numbers come from Explee.", status: 409 };
    const sent = whole(patch.sent ?? row.emails_sent, 1_000_000), replies = whole(patch.replies ?? row.replies, 1_000_000), hot = whole(patch.hot ?? row.hot, 1_000_000);
    if (sent === null || replies === null || hot === null) return { error: "Enter whole numbers.", status: 400 };
    if (sent < row.emails_sent) return { error: `Sent can't go below ${row.emails_sent}: those emails are already charged.`, status: 400 };
    if (replies > sent || hot > replies) return { error: "Replies can't be more than sent, and interested can't be more than replies.", status: 400 };
    const { data: p } = await db.from("profiles").select("email_balance").eq("id", row.owner_id).maybeSingle();
    const left = Math.max(0, p?.email_balance ?? 0);
    if (sent - row.emails_billed > left) return { error: `This client has ${left} emails left. Add emails to their account first.`, status: 409 };
    const { error } = await db.rpc("bill_campaign", { p_campaign: id, p_sent: sent, p_replies: replies, p_hot: hot });
    if (error) return { error: "Couldn't save the numbers. Try again.", status: 500 };
  }

  if (Object.keys(set).length) {
    // Not over a withdrawal that happened while this form was open.
    const { data: saved, error } = await db.from("campaigns").update(set).eq("id", id).neq("status", "archived").select("id");
    if (error) return { error: /duplicate|unique/i.test(error.message) ? "That Explee campaign is already linked to another client." : "Couldn't save. Try again.", status: 400 };
    if (!saved?.length) return { error: "The client withdrew this campaign.", status: 409 };
  }
  return { ok: true, message: "Saved. The client sees it now." };
}

export async function launchCampaignFor(id: string): Promise<Done> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const { data } = await db.from("campaigns").select(COLUMNS).eq("id", id).maybeSingle();
  if (!data) return { error: "That campaign no longer exists.", status: 404 };
  const r = await launchRow(data as unknown as Row);
  return "error" in r ? r : { ok: true, message: `Started in Explee as campaign ${r.providerId}.` };
}

export async function updateClient(id: string, patch: { emails?: unknown; ref?: unknown; plan?: unknown; clearRequest?: unknown }): Promise<Done> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const { data: p } = await db.from("profiles").select("id, plan, email_balance").eq("id", id).maybeSingle();
  if (!p) return { error: "That client has no profile yet. They need to sign in once.", status: 404 };
  // The form sends one id per press, so a retry or a double click never adds emails twice.
  const ref = typeof patch.ref === "string" && /^[\w-]{8,64}$/.test(patch.ref) ? `admin:${patch.ref}` : null;
  const said: string[] = [];

  if (patch.plan !== undefined) {
    if (!isPlan(patch.plan)) return { error: "Unknown plan.", status: 400 };
    const plan = PLANS[patch.plan];
    if (!ref) return { error: "Refresh the page and try again.", status: 400 };
    if (plan.id !== "free" && plan.id !== p.plan) await grantEmails(id, plan.emails, "plan", ref);
    const { error } = await db.from("profiles").update({ plan: plan.id, ...(plan.id === "free" ? {} : { paid_ever: true }) }).eq("id", id);
    if (error) return { error: "Couldn't change the plan. Press the button again.", status: 500 };
    said.push(plan.id === "free" ? "Moved to Free." : plan.id === p.plan ? `Already on ${plan.name}.` : `${plan.name} is on, with ${plan.emails.toLocaleString("en-US")} emails added.`);
  }
  if (patch.emails !== undefined) {
    const n = Number(patch.emails);
    if (!Number.isInteger(n) || !n || Math.abs(n) > 20_000) return { error: "Enter a whole number up to 20,000.", status: 400 };
    if (n < 0 && p.email_balance + n < 0) return { error: `They have ${p.email_balance} emails. You can't take away more than that.`, status: 400 };
    if (!ref) return { error: "Refresh the page and try again.", status: 400 };
    await grantEmails(id, n, "adjust", ref);
    if (n > 0) await db.from("profiles").update({ paid_ever: true }).eq("id", id).then(() => {});
    said.push(n > 0 ? `${n.toLocaleString("en-US")} emails added. All their replies are open.` : `${Math.abs(n).toLocaleString("en-US")} emails taken away.`);
  }
  if (said.length) await resumeAfterPayment(id).catch((e) => console.error("[admin] resume", id, e));
  if (patch.clearRequest === true) {
    const { error } = await db.auth.admin.updateUserById(id, { app_metadata: { request: null } });
    if (error) return { error: "Couldn't clear the request.", status: 500 };
    said.push("Request cleared.");
  }
  return { ok: true, message: said.join(" ") || "Nothing changed." };
}

/** What counts as work we must not delete by accident. */
const HOLDS = [["campaigns", "campaigns"], ["projects", "projects"], ["leads", "leads"], ["replies", "replies"], ["payments", "payments"],
  ["room_items", "data room files"], ["room_links", "data room links"], ["integrations", "integrations"], ["suppressions", "blocked contacts"]] as const;

/**
 * Deletes an unused account for good; the database removes its profile and settings with it.
 * Refuses an admin, an account that paid, one that holds any work, and one it can't fully check.
 * `check` only reports.
 */
export async function deleteClient(id: string, email: unknown, check: boolean): Promise<Done> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const { data, error } = await db.auth.admin.getUserById(id);
  const user = data?.user;
  if (error || !user) return { error: "No account with that id.", status: 404 };
  if (typeof email !== "string" || !user.email || email.trim().toLowerCase() !== user.email.toLowerCase()) return { error: "The email doesn't match that account.", status: 400 };
  if (isAdminEmail(user.email)) return { error: "That's an admin account, so it can't be deleted.", status: 403 };
  const [profile, ...counts] = await Promise.all([
    db.from("profiles").select("paid_ever").eq("id", id).maybeSingle(),
    ...HOLDS.map(([table]) => db.from(table).select("*", { count: "exact", head: true }).eq("owner_id", id)),
  ]);
  if (profile.error || counts.some((c) => c.error || c.count === null)) return { error: "Couldn't check what this account holds, so nothing was deleted.", status: 502 };
  const held = HOLDS.flatMap(([, label], i) => (counts[i].count ? [`${counts[i].count} ${label}`] : []));
  if (profile.data?.paid_ever) held.unshift("a payment or added emails");
  if (held.length) return { error: `Not deleted. This account has ${held.join(", ")}.`, status: 409 };
  if (check) return { ok: true, message: "Unused. Safe to delete." };
  const gone = await db.auth.admin.deleteUser(id);
  if (gone.error) return { error: "Couldn't delete the account. Refresh and check before trying again.", status: 502 };
  forgetAccess(id);
  return { ok: true, message: `${user.email} is deleted.` };
}

/** What a client may ask for, by id. Null when it isn't on the price list. */
export function requestLabel(kind: unknown, item: unknown): string | null {
  if (kind === "plan" && isPlan(item) && item !== "free") return `${PLANS[item].name} plan ($${PLANS[item].price} a month)`;
  const pack = kind === "topup" ? TOPUPS.find((t) => t.id === item) : null;
  return pack ? `${pack.emails.toLocaleString("en-US")} emails ($${pack.price})` : null;
}
