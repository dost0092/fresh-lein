import "server-only";

import { currentUser, supabaseAdmin } from "./supabase/server";
import { currentProjectId } from "./data";
import { explee, hasExplee, type Copy, type Mailbox, type StepPerformance, type UsageDay } from "./explee";
import type { Sourced } from "./types";

// Everything about sending that isn't a campaign: balance and spend, the mailboxes that
// send, the sender name, the do-not-contact list and live reply notifications. Real data
// from the sending provider when it's connected; a clearly labelled sample otherwise.

export type SendingOverview = {
  balanceUsd: number;
  sendStatus: "ok" | "no_card" | "no_funds";
  spentTodayUsd: number;
  dailyBudgetUsd: number;
  emailPriceUsd: number;
  usage: UsageDay[];
  totals: { emails: number; spendUsd: number };
  senderName: string;
  mailboxes: Mailbox[];
  warmup: { days: number; capped: boolean } | null;
  live: boolean;
};

export async function sendingOverview(): Promise<Sourced<SendingOverview>> {
  if (!hasExplee()) throw new Error("Sending isn't connected on the server yet.");
  const project = await currentProjectId().catch(() => null);
  const [billing, usage, boxes, hooks] = await Promise.all([
    explee.billing(),
    explee.usage(30).catch(() => null),
    project ? explee.mailboxes(project).catch(() => null) : null,
    project ? explee.listWebhooks(project).catch(() => null) : null,
  ]);
  return {
    demo: false,
    data: {
      balanceUsd: billing.balance_usd, sendStatus: billing.send_status, spentTodayUsd: billing.spent_today_usd,
      dailyBudgetUsd: billing.daily_budget_usd, emailPriceUsd: billing.email_price_usd,
      usage: usage?.days ?? [], totals: { emails: usage?.total_emails_sent ?? 0, spendUsd: usage?.total_spend_usd ?? 0 },
      senderName: boxes?.sender_name ?? "", mailboxes: boxes?.data ?? [],
      warmup: boxes ? { days: boxes.shared.days, capped: boxes.shared.capped } : null,
      live: Boolean(hooks?.webhooks?.length),
    },
  };
}

export async function setSenderName(name: string): Promise<{ demo: boolean }> {
  if (!hasExplee()) return { demo: true };
  const project = await currentProjectId();
  if (!project) throw new Error("Launch your first campaign to set up sending, then set the sender name.");
  await explee.setSenderName(project, name);
  return { demo: false };
}

// ── Do-not-contact ──────────────────────────────────────────

const DOMAIN_RE = /^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Pull emails and domains out of free text ("don't contact acme.com or jo@x.io"). */
export function parseSuppress(text: string): { emails: string[]; domains: string[] } {
  const words = text.toLowerCase().split(/[\s,;]+/).map((w) => w.replace(/^[<(]+|[>).!?]+$/g, "").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""));
  const emails = [...new Set(words.filter((w) => EMAIL_RE.test(w)))];
  const domains = [...new Set(words.filter((w) => !w.includes("@") && DOMAIN_RE.test(w)))];
  return { emails, domains };
}

export async function suppress(list: { emails: string[]; domains: string[] }): Promise<{ added: number; demo: boolean }> {
  const emails = list.emails.slice(0, 500), domains = list.domains.slice(0, 500);
  if (!emails.length && !domains.length) return { added: 0, demo: !hasExplee() };
  let added = emails.length + domains.length;
  if (hasExplee()) {
    const [p, c] = await Promise.all([
      emails.length ? explee.suppressPeople(emails.map((email) => ({ email }))) : null,
      domains.length ? explee.suppressCompanies(domains) : null,
    ]);
    added = (p?.added ?? 0) + (c?.added ?? 0);
  }
  const { db, user } = await currentUser();
  if (db && user) {
    await db.from("suppressions").upsert(
      [...emails.map((value) => ({ owner_id: user.id, kind: "email", value })), ...domains.map((value) => ({ owner_id: user.id, kind: "domain", value }))],
      { onConflict: "owner_id,kind,value", ignoreDuplicates: true },
    );
  }
  return { added, demo: !hasExplee() };
}

export async function listSuppressions(): Promise<{ kind: "email" | "domain"; value: string; created_at: string }[]> {
  const { db, user } = await currentUser();
  if (!db || !user) return [];
  const { data } = await db.from("suppressions").select("kind, value, created_at").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(500);
  return (data ?? []) as { kind: "email" | "domain"; value: string; created_at: string }[];
}

// ── Live notifications ──────────────────────────────────────

const EVENTS = ["hot_lead.received", "reply.received", "lead.erased", "meeting.booked", "meeting.moved", "meeting.canceled"];

/** Ask the provider to POST every reply and hot lead to this deployment as it happens. */
export async function connectLiveEvents(origin: string): Promise<{ connected: boolean; reason?: string }> {
  if (!hasExplee()) return { connected: false, reason: "Connect sending first." };
  const admin = supabaseAdmin();
  if (!admin) return { connected: false, reason: "Connect the database first, so events have somewhere to land." };
  if (/localhost|127\.0\.0\.1/.test(origin)) return { connected: false, reason: "Live events need the deployed site, not localhost." };
  const project = await currentProjectId();
  if (!project) return { connected: false, reason: "Launch your first campaign, then connect live events." };
  const url = `${origin}/api/webhooks/provider`;
  const { webhooks } = await explee.listWebhooks(project);
  if (webhooks?.some((w) => w.url === url)) return { connected: true };
  const hook = await explee.addWebhook(project, url, EVENTS);
  await admin.from("provider_webhooks").upsert({ id: hook.id, project_id: String(project), url, secret: hook.secret, events: hook.events });
  return { connected: true };
}

// ── Campaign insights and copy ──────────────────────────────

export async function campaignInsights(id: string): Promise<Sourced<{ steps: StepPerformance[]; copy: Copy | null }>> {
  if (!hasExplee()) return { demo: false, data: { steps: [], copy: null } };
  const [perf, copy, def] = await Promise.all([explee.emailPerformance(id).catch(() => null), explee.getCopy(id).catch(() => null), explee.getCampaign(id).catch(() => null)]);
  // While the emails are written per person, what steers them is the campaign's brief, not the stored text.
  return { demo: false, data: { steps: perf?.steps ?? [], copy: copy?.mode === "instructions" ? { ...copy, subject: "", body: def?.instructions ?? "" } : copy } };
}

export async function saveCopy(id: string, copy: { mode: "instructions" | "my_copy"; subject: string; body: string }): Promise<Sourced<Copy | null>> {
  if (!hasExplee()) throw new Error("Sending isn't connected on the server yet.");
  const now = await explee.getCopy(id);
  if (copy.mode === "instructions") {
    await explee.setWriting(id, { instructions: copy.body });
    if (now.mode === "my_copy") {
      if (now.source === "project") await explee.ownCopy(id);
      await explee.updateCopy(id, { mode: "instructions" });
    }
    return { demo: false, data: { ...now, ...copy, subject: "", warnings: [] } };
  }
  if (now.source === "project") await explee.ownCopy(id);
  return { demo: false, data: await explee.updateCopy(id, copy) };
}

// ── Lead tools ──────────────────────────────────────────────

export async function leadNote(campaignId: string, personId: string): Promise<string> {
  if (!hasExplee()) return "";
  return (await explee.leadNote(campaignId, personId).catch(() => null))?.note ?? "";
}
