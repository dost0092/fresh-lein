import "server-only";

import { balanceOf, dailyBudgetUsd } from "./billing";
import { CLOSED_MESSAGE, isClosedDomain } from "./closedDomains";
import { BOOKING } from "./booking";
import { launchCampaign } from "./data";
import { productDomain } from "./productDomain";
import { hasExplee } from "./explee";
import { alertAdmin } from "./notify";
import { missingFacts, missingMail } from "./facts";
import { goalIds, type OutreachGoal } from "./outreach";
import { isPlan, PLANS } from "./plans";
import { SETUP_HOURS, type Intake } from "./setup";
import { supabaseAdmin } from "./supabase/server";
import type { Goal, Proposal } from "./types";

// Every campaign a client submits waits here until someone on the team sets it up: the row is
// "proposed" (waiting), then "approved" (being set up), then "active". Nothing is sent before that.

const GOALS: Goal[] = ["investors", "buyers", "customers", "partners", "hiring"];
/** Counts against the plan's number of campaigns. */
export const OPEN = ["proposed", "approved", "launching", "review", "active"];
export const isRecordId = (id: string) => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);

const str = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\u0000/g, "").trim().slice(0, n) : "");
const strs = (v: unknown, count: number, n: number) => (Array.isArray(v) ? v.map((x) => str(x, n)).filter(Boolean).slice(0, count) : []);

/** Only the fields we know, each with a limit: this comes straight from a browser. */
export function cleanProposal(raw: unknown): Proposal {
  const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const first = p.sampleFirstEmail as { subject?: unknown; body?: unknown } | undefined;
  return {
    brief: str(p.brief, 3000),
    name: str(p.name, 140),
    goal: GOALS.includes(p.goal as Goal) ? (p.goal as Goal) : "customers",
    audienceSummary: str(p.audienceSummary, 800),
    targetTitles: strs(p.targetTitles, 12, 80),
    targetIndustries: strs(p.targetIndustries, 12, 80),
    locations: strs(p.locations, 12, 80),
    companySize: str(p.companySize, 100) || undefined,
    searchQuery: str(p.searchQuery, 600),
    offer: str(p.offer, 1200),
    problem: str(p.problem, 800) || undefined,
    proof: str(p.proof, 800) || undefined,
    noProof: p.noProof === true || undefined,
    amount: str(p.amount, 60) || undefined,
    signals: strs(p.signals, 12, 200),
    examples: strs(p.examples, 20, 120),
    avoid: strs(p.avoid, 12, 200),
    estimatedContacts: typeof p.estimatedContacts === "number" && Number.isFinite(p.estimatedContacts) ? Math.max(0, Math.round(p.estimatedContacts)) : undefined,
    emailPlan: (Array.isArray(p.emailPlan) ? p.emailPlan : []).slice(0, 6).map((e: { day?: unknown; angle?: unknown }) => ({ day: Math.max(0, Math.min(90, Number(e?.day) || 0)), angle: str(e?.angle, 1500) })),
    sampleFirstEmail: first && str(first.body, 3000) ? { subject: str(first.subject, 200), body: str(first.body, 3000) } : undefined,
    dailyBudgetUsd: 0,
    dealRoomUrl: /^https:\/\//.test(str(p.dealRoomUrl, 400)) ? str(p.dealRoomUrl, 400) : undefined,
  };
}

/** Which set of questions they answered. A goal the page didn't name is read from the campaign itself. */
function goalFor(goal: Goal, said: string): OutreachGoal {
  const known = goalIds.find((id) => id === said);
  const fits: Record<Goal, OutreachGoal[]> = { investors: ["raise"], buyers: ["re_buyers"], partners: ["partners", "re_partners"], customers: ["customers", "b2b"], hiring: ["customers"] };
  return known && fits[goal].includes(known) ? known : fits[goal][0];
}

export type Refusal = { error: string; status: number; upgrade?: boolean };

export async function submitCampaign(user: { id: string; email?: string | null }, input: {
  proposal: unknown; details?: unknown; projectId?: unknown; autopilot?: unknown; pace?: unknown;
}): Promise<{ id: string; dueAt: string } | Refusal> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const proposal = cleanProposal(input.proposal);
  const d = (input.details && typeof input.details === "object" ? input.details : {}) as Record<string, unknown>;
  if (isClosedDomain(productDomain(str(d.website, 300)))) return { error: CLOSED_MESSAGE, status: 403 };
  if (!proposal.name) return { error: "Give the campaign a name.", status: 400 };
  // Older screens and saved tabs don't ask for the facts a campaign needs.
  if (!str(d.goal, 20)) return { error: "Start this from New campaign. It asks for the few facts we need to find the right people.", status: 400 };
  // The page asks for all of these; this is for anything that skips the page.
  const mail = proposal.sampleFirstEmail;
  const sender = str(d.sender, 80), company = str(d.company, 80);
  const lacks = Object.values({
    ...missingFacts(goalFor(proposal.goal, str(d.goal, 20)), {
      company, audience: proposal.audienceSummary, titles: proposal.targetTitles, size: proposal.companySize ?? "", offer: proposal.offer ?? "",
      amount: proposal.amount ?? "", problem: proposal.problem ?? "", proof: proposal.proof ?? "", noProof: Boolean(proposal.noProof), sender,
    }),
    ...missingMail(mail?.subject ?? "", mail?.body ?? ""),
  })[0];
  if (lacks) return { error: lacks, status: 400 };

  const projectId = str(input.projectId, 64);
  if (projectId && !isRecordId(projectId)) return { error: "That project isn't in your workspace.", status: 404 };
  const [balance, { data: prof }, { data: project }] = await Promise.all([
    balanceOf(user.id),
    db.from("profiles").select("plan, name, company").eq("id", user.id).maybeSingle(),
    projectId ? db.from("projects").select("id, sender_name").eq("id", projectId).eq("owner_id", user.id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  if (projectId && !project) return { error: "That project isn't in your workspace.", status: 404 };
  if (balance <= 0) return { error: "You're out of emails. Add more to start this campaign.", upgrade: true, status: 402 };

  const plan = PLANS[isPlan(prof?.plan) ? prof.plan : "free"];
  let open = db.from("campaigns").select("id, name, created_at", { count: "exact" }).eq("owner_id", user.id).in("status", OPEN).order("created_at", { ascending: false }).limit(5);
  if (projectId) open = open.eq("project_id", projectId);
  const { data: had, count, error: countError } = await open;
  if (countError) return { error: "Couldn't check your campaigns. Try again.", status: 502 };
  // A double click or a retried request gets the first campaign back, not a second one.
  const twin = had?.find((c) => c.name === proposal.name && Date.now() - Date.parse(c.created_at) < 120_000);
  if (twin) return { id: String(twin.id), dueAt: new Date(Date.parse(twin.created_at) + SETUP_HOURS * 3_600_000).toISOString() };
  if ((count ?? 0) >= plan.campaigns) {
    return { error: `${plan.name} runs ${plan.campaigns} campaign${plan.campaigns === 1 ? "" : "s"} per project at a time. Withdraw or stop one, or ask for a bigger plan.`, upgrade: true, status: 402 };
  }

  const now = new Date();
  const dueAt = new Date(now.getTime() + SETUP_HOURS * 3_600_000).toISOString();
  const pace = Math.max(5, Math.min(Math.floor(Number(input.pace)) || 30, 100));
  const brief: Intake = {
    company,
    text: str(d.text, 3000), website: str(d.website, 300), market: str(d.market, 80), kind: str(d.kind, 60),
    audience: proposal.audienceSummary, problem: proposal.problem, offer: proposal.offer,
    sender: sender || project?.sender_name || prof?.name || "", email: user.email ?? "",
    submittedAt: now.toISOString(), dueAt,
  };
  const { data, error } = await db.from("campaigns").insert({
    owner_id: user.id, project_id: project?.id ?? null, name: proposal.name, goal: proposal.goal, brief, proposal,
    status: "proposed", volume: 0, daily_pace: pace, daily_budget_usd: dailyBudgetUsd(pace, balance),
    autopilot: input.autopilot !== false, demo: false, approved_at: now.toISOString(),
  }).select("id").single();
  if (error) { console.error("[queue] submit failed", error.message); return { error: "Couldn't save the campaign. Your brief is still here: try again.", status: 500 }; }
  const at = new Date(dueAt).toLocaleString("en-US", { timeZone: BOOKING.hostTz, weekday: "short", hour: "numeric", minute: "2-digit" });
  await alertAdmin(`New campaign, start it by ${at}`, {
    Campaign: proposal.name, Client: [prof?.name, user.email].filter(Boolean).join(", "), Company: prof?.company ?? "", Website: brief.website ?? "",
    Goal: brief.kind ?? "", "Who to reach": proposal.audienceSummary, Where: brief.market ?? "", Offer: (proposal.offer ?? "").slice(0, 400), Problem: (proposal.problem ?? "").slice(0, 300), Proof: (proposal.proof ?? "").slice(0, 300),
    "First email": proposal.sampleFirstEmail?.subject ?? "", "Emails a day": String(pace), Account: `${plan.name} plan, ${balance.toLocaleString("en-US")} emails left`,
  }, { path: `/app/admin#campaign-${data.id}`, replyTo: user.email ?? "" });
  return { id: String(data.id), dueAt };
}

export type Row = {
  id: string; owner_id: string; project_id: string | null; name: string; goal: string; brief: Intake | null; proposal: Proposal | null;
  status: string; provider_campaign_id: string | null; volume: number; daily_pace: number; autopilot: boolean;
  emails_sent: number; replies: number; hot: number; stop_reason: string | null; created_at: string; approved_at: string | null; synced_at: string | null;
};
export const COLUMNS = "id, owner_id, project_id, name, goal, brief, proposal, status, provider_campaign_id, volume, daily_pace, autopilot, emails_sent, replies, hot, stop_reason, created_at, approved_at, synced_at";

/** A client's own campaign that the team runs by hand (nothing linked to the sending account). */
export async function managedCampaign(ownerId: string, id: string): Promise<Row | null> {
  const db = supabaseAdmin();
  if (!db || !isRecordId(id)) return null;
  const { data } = await db.from("campaigns").select(COLUMNS).eq("id", id).eq("owner_id", ownerId).neq("status", "archived").maybeSingle();
  return (data as Row | null) ?? null;
}

/** Withdraw before it starts; after that, ask the team to pause, resume or stop it. */
export async function clientAsk(row: Row, action: "pause" | "resume" | "stop" | "archive", email: string): Promise<{ ok: true; requested?: boolean } | Refusal> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  const started = !["proposed", "approved", "draft"].includes(row.status);
  if (action === "archive") {
    if (started && !["stopped", "failed"].includes(row.status)) return { error: "Stop the campaign first.", status: 409 };
    // Conditional on the status we read, so a campaign that went live a moment ago isn't hidden.
    const { data, error } = await db.from("campaigns").update({ status: "archived" }).eq("id", row.id).eq("status", row.status).select("id");
    if (error) return { error: "Couldn't withdraw it. Try again.", status: 500 };
    if (!data?.length) return { error: "This campaign just changed. Refresh and try again.", status: 409 };
    if (!started) await alertAdmin("Campaign withdrawn", { Campaign: row.name, Client: email });
    return { ok: true };
  }
  if (!started) return { error: "This campaign hasn't started yet. You can withdraw it instead.", status: 409 };
  const brief: Intake = { ...(row.brief ?? {}), ask: action, askAt: new Date().toISOString() };
  const { error } = await db.from("campaigns").update({ brief }).eq("id", row.id);
  if (error) return { error: "Couldn't send your request. Try again.", status: 500 };
  await alertAdmin(`Client asked to ${action} a campaign`, { Campaign: row.name, Client: email });
  return { ok: true, requested: true };
}

/** Admin: creates and starts a waiting campaign on the sending account, once its API key is set. */
export async function launchRow(row: Row): Promise<{ ok: true; providerId: string } | Refusal> {
  const db = supabaseAdmin();
  if (!db) return { error: "Accounts aren't connected on this server.", status: 503 };
  if (!hasExplee()) return { error: "Add EXPLEE_API_KEY in Vercel first, or link the campaign by hand.", status: 409 };
  if (row.provider_campaign_id) return { error: "This campaign is already linked.", status: 409 };
  // Take it before the slow part: a second click or the other admin can't launch it twice.
  const { data: taken } = await db.from("campaigns").update({ status: "launching" }).eq("id", row.id).in("status", ["proposed", "approved"]).is("provider_campaign_id", null).select("id");
  if (!taken?.length) return { error: "Someone is already setting this one up. Refresh.", status: 409 };
  try {
    const [emailsLeft, { data: prof }, { data: project }] = await Promise.all([
      balanceOf(row.owner_id),
      db.from("profiles").select("name, company, email").eq("id", row.owner_id).maybeSingle(),
      row.project_id ? db.from("projects").select("id, name, sender_name").eq("id", row.project_id).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    const p = row.proposal!;
    const budget = dailyBudgetUsd(row.daily_pace, emailsLeft);
    const done = await launchCampaign({ ...p, problem: p.problem || row.brief?.problem, dailyBudgetUsd: budget, searchQuery: p.searchQuery || p.audienceSummary }, {
      pace: row.daily_pace, emailsLeft, dailyBudgetUsd: budget,
      sender: { name: row.brief?.sender || project?.sender_name || prof?.name || "", company: row.brief?.company || project?.name || prof?.company || "", roomUrl: p.dealRoomUrl },
      project: project ? { id: project.id, ownerId: row.owner_id, ownerEmail: prof?.email ?? "" } : null,
    });
    const { error } = await db.from("campaigns").update({ provider_campaign_id: done.campaignId, daily_pace: done.pace, daily_budget_usd: budget }).eq("id", row.id);
    if (error) return { error: `Started as campaign ${done.campaignId}, but it couldn't be saved here. Link that number by hand.`, status: 500 };
    return { ok: true, providerId: done.campaignId };
  } catch (e) {
    await db.from("campaigns").update({ status: "approved" }).eq("id", row.id).is("provider_campaign_id", null);
    return { error: (e as Error).message, status: 502 };
  }
}
