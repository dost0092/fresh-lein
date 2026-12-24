import "server-only";

import { createHash } from "node:crypto";
import { explee, hasExplee, ProviderError, type ExpleeCampaign, type ExpleePerson, type InboxContact } from "./explee";
import { mine, type Owner } from "./account";
import { openReplyKeys, withReplyAccess } from "./billing";
import { supabaseAdmin } from "./supabase/server";
import { countryName } from "./markets";
import { providerBrief } from "./providerBrief";
import { describeCompany, ensureProviderProject } from "./providerProject";
import { toStatus } from "./providerStatus";
import { alertOps } from "./notify";
import { PRICE_PER_EMAIL } from "./plans";
import type { Intake } from "./setup";
import type { Analytics, Campaign, CampaignStatus, Lead, Person, Proposal, Reply, Sourced } from "./types";

// Every getter returns real data from the sending provider. Until sending is connected
// on the server they return empty lists; nothing here is ever made up.

const NOT_CONNECTED = "Sending isn't connected on the server yet.";
const emptyAnalytics: Analytics = { contacted: 0, delivered: 0, opened: 0, replied: 0, interested: 0, spendUsd: 0, daily: [] };

/** The caller's campaigns on the sending account (all of them when accounts aren't connected). */
async function myCampaigns(o: Owner): Promise<ExpleeCampaign[]> {
  const { campaigns } = await explee.listCampaigns();
  return mine(o, campaigns ?? [], (c) => c.id);
}

/** Our own status → the word the client's screens use. */
export const clientStatus = (s: string): CampaignStatus => (s === "proposed" ? "queued" : s === "approved" ? "setup" : (s as CampaignStatus));

/** Provider lifecycle → FreshLien status. `review` = leads found, waiting for your approval. */

async function campaignRow(c: ExpleeCampaign): Promise<Campaign> {
  const a = await explee.campaignAnalytics(c.id).catch(() => null);
  return {
    id: String(c.id),
    name: c.name || "Untitled campaign",
    status: toStatus(a?.status ?? c.status, a?.status_reason),
    dailyBudgetUsd: c.daily_limit_usd ?? a?.daily_budget_usd ?? undefined,
    peopleFound: a?.collected_leads_total ?? undefined,
    metricsUnavailable: !a,
    contacted: a?.emails_sent ?? 0,
    replies: a?.total_replies ?? 0,
    interested: a?.hot_leads ?? 0,
  };
}

export async function getCampaigns(o: Owner = null): Promise<Sourced<Campaign[]>> {
  const db = o ? supabaseAdmin() : null;
  const rows = hasExplee() && (!o || o.campaignIds.size) ? await Promise.all((await myCampaigns(o)).map(campaignRow)) : [];
  if (!db || !o) return { demo: false, data: rows };
  // Our own record adds the project, autopilot and why a campaign stopped by itself.
  const { data: ours, error } = await db.from("campaigns").select("id, name, brief, proposal, volume, emails_sent, replies, hot, provider_campaign_id, project_id, autopilot, stop_reason, status, created_at, goal, approved_at, synced_at, daily_pace, daily_budget_usd").eq("owner_id", o.userId).neq("status", "archived");
  if (error) throw new Error("Could not load campaign records. Try again.");
  const remote = new Map(rows.map((c) => [c.id, c]));
  return {
    demo: false,
    data: (ours ?? []).map((r): Campaign => {
      const c = r.provider_campaign_id ? remote.get(String(r.provider_campaign_id)) : undefined;
      const intake = (r.brief ?? undefined) as Intake | undefined;
      const proposal = (r.proposal ?? undefined) as Proposal | undefined;
      const shared = {
        recordId: String(r.id), goal: r.goal ?? undefined, approvedAt: r.approved_at ?? undefined, syncedAt: r.synced_at ?? undefined, dailyPace: r.daily_pace ?? undefined,
        brief: proposal?.brief || intake?.text || undefined, intake, proposal, projectId: r.project_id ?? undefined, autopilot: r.autopilot, stopReason: r.stop_reason, createdAt: r.created_at,
      };
      if (c) return { ...c, ...shared, status: r.stop_reason ? "paused" : c.status };
      // Waiting for the team, or run by them: the numbers are the ones on our own record.
      return {
        ...shared, id: String(r.id), managed: true, name: r.name || "Untitled campaign", status: clientStatus(String(r.status)),
        peopleFound: r.volume || undefined, contacted: r.emails_sent ?? 0, replies: r.replies ?? 0, interested: r.hot ?? 0,
      };
    }),
  };
}

function sentimentOf(intent: string | null | undefined, needsReply: boolean): Reply["sentiment"] {
  const i = (intent ?? "").toLowerCase();

  if (i.includes("unsub")) return "unsubscribe";
  if (i.includes("question") || i.includes("info")) return "question";
  if (i === "not_interested" || i.includes("later") || i.includes("not_now")) return "not_now";
  if (i === "hot_lead" || needsReply) return "interested";
  return "other";
}

export async function getReplies(o: Owner = null, requested?: string | null): Promise<Sourced<Reply[]>> {
  if (!hasExplee()) return { data: [], demo: false };
  const campaigns = await myCampaigns(o);
  const live = campaigns.filter((c) => c.status !== "discovery");
  const inboxes = await Promise.all(live.map(async (c) => ({ c, contacts: (await explee.campaignInbox(c.id).catch(() => ({ contacts: [] as InboxContact[] }))).contacts ?? [] })));
  const replied = inboxes
    .flatMap(({ c, contacts }) => contacts.filter((x) => x.reply_count > 0 && x.person_id && !x.erased).map((x) => ({ c, x })))
    .sort((a, b) => (b.x.latest_reply_at ?? "").localeCompare(a.x.latest_reply_at ?? ""))
    .filter(({ c, x }, i) => i < 40 || (requested && `${c.id}-${x.person_id}` === requested));

  const all = await Promise.all(replied.map(async ({ c, x }): Promise<Reply> => {
    const t = await explee.thread(c.id, x.person_id!).catch(() => null);
    const last = [...(t?.messages ?? [])].reverse().find((m) => m.type === "reply");
    const body = last?.body_text ?? "";
    return {
      id: `${c.id}-${x.person_id}`,
      campaignId: String(c.id),
      campaignName: c.name || "Campaign",
      personId: x.person_id!,
      name: t?.lead?.name || x.name || x.email || "Unknown",
      title: t?.lead?.job_title || undefined,
      company: t?.lead?.company_name || undefined,
      email: x.email || t?.lead?.email || undefined,
      sentiment: sentimentOf(last?.intent ?? x.latest_intent, x.needs_reply),
      leadStatus: x.lead_status ?? null,
      needsReply: x.needs_reply,
      snippet: body.slice(0, 140),
      body,
      receivedAt: x.latest_reply_at ?? last?.ts ?? new Date().toISOString(),
      subject: (t?.messages ?? []).find((m) => m.subject)?.subject?.replace(/^(re|fwd?):\s*/i, "") || undefined,
      messages: (t?.messages ?? []).filter((m) => m.body_text).map((m, i) => ({
        id: `${x.person_id}-${i}`,
        direction: m.type === "reply" ? "received" as const : "sent" as const,
        subject: m.subject || undefined,
        body: m.body_text ?? "",
        at: m.ts ?? "",
      })),
    };
  }));
  return { data: o ? await withReplyAccess(o.userId, all) : all, demo: false };
}

export async function getLeads(o: Owner = null): Promise<Sourced<Lead[]>> {
  if (!hasExplee()) return { data: [], demo: false };
  const [{ leads }, campaigns] = await Promise.all([explee.hotLeads(), myCampaigns(o)]);
  const names = new Map(campaigns.map((c) => [c.id, c.name || "Campaign"]));
  // Free accounts see only the people whose replies they have opened.
  const open = o ? await openReplyKeys(o.userId) : null;
  return {
    demo: false,
    data: mine(o, leads ?? [], (l) => l.campaign_id).filter((l) => !l.erased && (!open || open.has(`${l.campaign_id}:${l.person_id}`))).map((l) => ({
      id: `${l.campaign_id}-${l.person_id}`,
      campaignId: String(l.campaign_id),
      name: l.name || "Unknown",
      title: l.job_title || undefined,
      company: l.company_name || undefined,
      email: l.email || undefined,
      campaignName: names.get(l.campaign_id) ?? "Campaign",
      status: "interested",
      lastActivity: l.replied_at ?? l.became_hot_at ?? new Date().toISOString(),
    })),
  };
}

export async function getAnalytics(o: Owner = null): Promise<Sourced<Analytics>> {
  if (o) {
    // Signed in: the same records the campaign list shows, so both pages always agree.
    const { data: list } = await getCampaigns(o);
    if (list.some((c) => c.metricsUnavailable)) throw new Error("Some campaigns could not be measured. Refresh to retry.");
    const add = (f: (c: Campaign) => number) => list.reduce((n, c) => n + f(c), 0);
    const sent = add((c) => c.contacted);
    return { demo: false, data: { ...emptyAnalytics, deliveryTracked: false, contacted: sent, replied: add((c) => c.replies), interested: add((c) => c.interested), spendUsd: Number((sent * PRICE_PER_EMAIL).toFixed(2)) } };
  }
  if (!hasExplee()) return { data: emptyAnalytics, demo: false };
  const campaigns = await myCampaigns(o);
  const rows = await Promise.all(campaigns.map((c) => explee.campaignAnalytics(c.id).catch(() => null)));
  if (rows.some((row) => !row)) throw new Error("Some campaigns could not be measured. Refresh to retry.");
  const sum = (f: (a: NonNullable<(typeof rows)[number]>) => number) => rows.reduce((n, a) => n + (a ? f(a) : 0), 0);
  const contacted = sum((a) => a.emails_sent);
  return {
    demo: false,
    data: { contacted, deliveryTracked: false, delivered: 0, opened: 0, replied: sum((a) => a.total_replies), interested: sum((a) => a.hot_leads), spendUsd: sum((a) => a.spend_usd), daily: [] },
  };
}

export function toPerson(p: ExpleePerson): Person {
  const where = [p.company_city, p.geo || p.company_geo ? countryName((p.geo || p.company_geo)!) : ""].filter(Boolean).join(", ");
  return {
    name: [p.first_name, p.last_name].filter(Boolean).join(" ") || "Unknown",
    title: p.title || undefined,
    company: p.company_name || undefined,
    location: where || undefined,
    linkedin: p.linkedin_url || undefined,
  };
}

export async function searchPeople(query: string, limit = 10): Promise<Sourced<Person[]>> {
  if (!hasExplee()) throw new Error(NOT_CONNECTED);
  const f = await explee.nlToFilters(query);
  const res = await explee.searchPeople({ people_filters: f.people_filters, company_filters: f.companies_filters, page_size: limit });
  return { demo: false, data: (res.people ?? []).slice(0, limit).map(toPerson) };
}

/** A user-approved, per-person first email from the deal canvas. */
export type ApprovedMessage = { name: string; company?: string; email?: string; linkedin?: string; subject: string; body: string };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * The project every campaign sends from. Set FRESHLIEN_PROJECT_ID to pin one; otherwise the
 * first ready project is used, and if there's none, one is created from the plan and we
 * wait for the provider to finish setting it up (about 1–2 minutes).
 */
/** The project campaigns send from, if one is set up already (never creates one). */
export async function currentProjectId(): Promise<number | null> {
  const pinned = Number(process.env.FRESHLIEN_PROJECT_ID);
  if (pinned) return pinned;
  const { projects } = await explee.listProjects();
  return (projects ?? []).find((x) => x.status === "ready" && !x.paused_for_review)?.id ?? null;
}

async function sendingProject(p: Proposal): Promise<number> {
  const existing = await currentProjectId();
  if (existing) return existing;
  const domain = process.env.FRESHLIEN_SENDER_DOMAIN;
  const created = await explee.createProject(domain
    ? { domain }
    : { no_website: { business: (p.offer || p.audienceSummary).slice(0, 500), customer: p.audienceSummary.slice(0, 500), geo: p.locations.join(", ") || "Worldwide" } });
  for (let i = 0; i < 16; i++) {
    const now = await explee.getProject(created.id);
    if (now.status === "ready") return now.id;
    if (now.status === "failed") throw new Error("Your sending workspace couldn't be set up. Check the company details and try again.");
    await wait(10_000);
  }
  throw new Error("Your sending workspace is still being set up. Try launching again in a minute.");
}

export type LaunchOptions = {
  /** Emails a day while running. The provider budget follows it, capped by what the owner has left. */
  pace: number;
  /** Emails the owner can still send. Launch refuses at zero. */
  emailsLeft: number;
  dailyBudgetUsd: number;
  sender?: { name?: string; company?: string; proof?: string; roomUrl?: string };
  /** The FreshLien project this campaign belongs to: it sends from that project's own provider project. */
  project?: { id: string; ownerId: string; ownerEmail: string } | null;
};

/** Same plan, same project, same hour → same key: a retried launch returns the first campaign. */
function launchKey(p: Proposal, scope: string): string {
  const hour = new Date().toISOString().slice(0, 13);
  return `fl-${createHash("sha256").update([scope, p.name, p.searchQuery, p.offer, p.locations.join(","), hour].join("|")).digest("hex").slice(0, 40)}`;
}

/**
 * How every email is written, from the email the client approved. The provider reviews a brief before it
 * saves it. When it refuses ours, its own writer takes over and the team is told.
 */
async function setBrief(id: number, w: ReturnType<typeof providerBrief>["writing"], began: number) {
  await explee.ownCopy(id).catch(() => {});
  try { await explee.setWriting(id, w); }
  catch (e) {
    const status = e instanceof ProviderError ? e.status : 0;
    if (status === 503 && Date.now() - began < 120_000) { await explee.setWriting(id, w); return; }
    if (status !== 422) throw e;
    // One of the two may still pass on its own.
    const each = await Promise.allSettled([
      explee.setWriting(id, { instructions: w.instructions }),
      explee.setWriting(id, { followup_instructions: w.followup_instructions, language: w.language }),
    ]);
    if (each.some((r) => r.status === "rejected")) throw e;
  }
}

/**
 * Creates the campaign and starts the search for people. Never fails over something optional:
 * writing rules, budget and setup steps fall back and are retried by the sync.
 * Budget is set once the campaign is sending (the provider refuses it before).
 */
export async function launchCampaign(p: Proposal, o: LaunchOptions): Promise<{ campaignId: string; pace: number; started: boolean }> {
  if (!hasExplee()) throw new Error(NOT_CONNECTED);
  if (o.emailsLeft <= 0) throw new Error("You're out of emails. Add more to launch this campaign.");
  const pace = Math.max(5, Math.min(Math.floor(o.pace) || 40, 500));

  const began = Date.now();
  const brief = providerBrief(p, { company: o.sender?.company, sender: o.sender?.name, roomUrl: o.sender?.roomUrl });
  const projectId = o.project
    ? await ensureProviderProject(o.project.id, o.project.ownerEmail, {
        business: brief.profile.description || p.audienceSummary, customer: p.audienceSummary, geo: brief.campaign.target_geography,
      })
    : await sendingProject(p);
  // Before the campaign, because its search and its emails read the company profile.
  if (o.project) {
    const missed = await describeCompany(projectId, brief);
    if (missed.length) await alertOps("Company details not saved at the provider", { provider_project: projectId, errors: missed.join(" | ") });
  }

  const campaign = await explee.createCampaign({ project_id: projectId, ...brief.campaign }, launchKey(p, `${o.project?.id ?? "shared"}:${projectId}`));

  await setBrief(campaign.id, brief.writing, began)
    .catch((e) => alertOps("Email brief not accepted: check the first email before approving", { campaign: campaign.id, error: (e as Error).message }));

  // Start = find the people. If the provider's own agent still holds the controls, take them back once.
  let started = await explee.startCampaign(campaign.id).then(() => true).catch((e) => e);
  if (started instanceof ProviderError && started.status === 409) {
    await explee.setAutopilot(projectId, { autopilot_enabled: false, auto_reply_enabled: false }).catch(() => {});
    started = await explee.startCampaign(campaign.id).then(() => true).catch((e) => e);
  }
  if (started !== true) await alertOps("Campaign start deferred to the next sync", { campaign: campaign.id, provider_project: projectId, error: (started as Error)?.message });
  return { campaignId: String(campaign.id), pace, started: started === true };
}

export async function approveCampaign(id: string): Promise<{ demo: boolean }> {
  if (!hasExplee()) throw new Error(NOT_CONNECTED);
  await explee.approveCampaign(id);
  return { demo: false };
}

export async function campaignReview(id: string): Promise<Sourced<{ people: Person[]; emails: { to: string; subject: string; body: string }[] }>> {
  if (!hasExplee()) return { demo: false, data: { people: [], emails: [] } };
  const [leads, preview] = await Promise.all([
    explee.collectedLeads(id, 20).catch(() => ({ data: [] })),
    explee.previewEmail(id).catch(() => ({ emails: [] })),
  ]);
  return {
    demo: false,
    data: {
      people: (leads.data ?? []).map((l) => ({
        name: l.name || [l.first_name, l.last_name].filter(Boolean).join(" ") || "Unknown",
        title: l.job_title || l.title || undefined,
        company: l.company_name || undefined,
        location: l.country ? countryName(l.country) : undefined,
        linkedin: l.linkedin_url || undefined,
      })),
      emails: (preview.emails ?? []).filter((e) => !e.error && e.body).map((e) => ({
        to: [e.lead_first_name, e.lead_last_name].filter(Boolean).join(" ") + (e.lead_company ? `, ${e.lead_company}` : ""),
        subject: e.subject ?? "",
        body: e.body ?? "",
      })),
    },
  };
}

export async function setCampaignState(id: string, action: "pause" | "resume"): Promise<{ demo: boolean }> {
  if (!hasExplee()) throw new Error(NOT_CONNECTED);
  if (action === "pause") await explee.stopCampaign(id);
  else await explee.startCampaign(id);
  return { demo: false };
}

export async function sendReply(campaignId: string, personId: string, body: string): Promise<{ demo: boolean }> {
  if (!hasExplee()) throw new Error(NOT_CONNECTED);
  await explee.reply(campaignId, personId, body);
  return { demo: false };
}
