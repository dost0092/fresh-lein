import "server-only";

import { explee, hasExplee, type ExpleeCampaign, type ExpleePerson, type InboxContact } from "./explee";
import { mine, type Owner } from "./account";
import { countryName } from "./markets";
import { demoAnalytics, demoCampaigns, demoLeads, demoPeople, demoReplies } from "./demo";
import { PLANS } from "./plans";
import type { Analytics, Campaign, CampaignStatus, Lead, Person, Proposal, Reply, Sourced } from "./types";

// Every getter returns real data from the sending provider when it's connected,
// and labelled demo data otherwise.

/** The caller's campaigns on the sending account (all of them when accounts aren't connected). */
async function myCampaigns(o: Owner): Promise<ExpleeCampaign[]> {
  const { campaigns } = await explee.listCampaigns();
  return mine(o, campaigns ?? [], (c) => c.id);
}

/** Provider lifecycle → FreshLien status. `review` = leads found, waiting for your approval. */
function toStatus(raw: string): CampaignStatus {
  const s = raw.toLowerCase();
  if (s === "review") return "review";
  if (s === "outreach" || s === "listening" || s === "sending") return "active";
  if (s === "starting" || s === "searching") return "launching";
  if (s === "error") return "failed";
  if (s === "archived" || s === "stopped") return "stopped";
  if (s === "paused") return "paused";
  return "draft"; // discovery
}

async function campaignRow(c: ExpleeCampaign): Promise<Campaign> {
  const a = await explee.campaignAnalytics(c.id).catch(() => null);
  return {
    id: String(c.id),
    name: c.name || "Untitled campaign",
    status: toStatus(a?.status ?? c.status),
    dailyBudgetUsd: c.daily_limit_usd ?? a?.daily_budget_usd ?? undefined,
    contacted: a?.emails_sent ?? 0,
    replies: a?.total_replies ?? 0,
    interested: a?.hot_leads ?? 0,
  };
}

export async function getCampaigns(o: Owner = null): Promise<Sourced<Campaign[]>> {
  if (!hasExplee()) return { data: demoCampaigns, demo: true };
  const campaigns = await myCampaigns(o);
  return { demo: false, data: await Promise.all(campaigns.map(campaignRow)) };
}

function sentimentOf(intent: string | null | undefined, needsReply: boolean): Reply["sentiment"] {
  const i = (intent ?? "").toLowerCase();
  if (i === "hot_lead" || needsReply) return "interested";
  if (i.includes("question") || i.includes("info")) return "question";
  if (i === "not_interested" || i.includes("later") || i.includes("not_now")) return "not_now";
  if (i.includes("unsub")) return "unsubscribe";
  return "other";
}

export async function getReplies(o: Owner = null): Promise<Sourced<Reply[]>> {
  if (!hasExplee()) return { data: demoReplies, demo: true };
  const campaigns = await myCampaigns(o);
  const live = campaigns.filter((c) => c.status !== "discovery");
  const inboxes = await Promise.all(live.map(async (c) => ({ c, contacts: (await explee.campaignInbox(c.id).catch(() => ({ contacts: [] as InboxContact[] }))).contacts ?? [] })));
  const replied = inboxes
    .flatMap(({ c, contacts }) => contacts.filter((x) => x.reply_count > 0 && x.person_id && !x.erased).map((x) => ({ c, x })))
    .sort((a, b) => (b.x.latest_reply_at ?? "").localeCompare(a.x.latest_reply_at ?? ""))
    .slice(0, 40);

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
  return { data: all, demo: false };
}

export async function getLeads(o: Owner = null): Promise<Sourced<Lead[]>> {
  if (!hasExplee()) return { data: demoLeads, demo: true };
  const [{ leads }, campaigns] = await Promise.all([explee.hotLeads(), myCampaigns(o)]);
  const names = new Map(campaigns.map((c) => [c.id, c.name || "Campaign"]));
  return {
    demo: false,
    data: mine(o, leads ?? [], (l) => l.campaign_id).filter((l) => !l.erased).map((l) => ({
      id: `${l.campaign_id}-${l.person_id}`,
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
  if (!hasExplee()) return { data: demoAnalytics, demo: true };
  const campaigns = await myCampaigns(o);
  const rows = await Promise.all(campaigns.map((c) => explee.campaignAnalytics(c.id).catch(() => null)));
  const sum = (f: (a: NonNullable<(typeof rows)[number]>) => number) => rows.reduce((n, a) => n + (a ? f(a) : 0), 0);
  const contacted = sum((a) => a.emails_sent);
  return {
    demo: false,
    data: { contacted, delivered: contacted, opened: 0, replied: sum((a) => a.total_replies), interested: sum((a) => a.hot_leads), spendUsd: sum((a) => a.spend_usd), daily: [] },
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
  if (!hasExplee()) return { data: demoPeople(query).slice(0, limit), demo: true };
  const f = await explee.nlToFilters(query);
  const res = await explee.searchPeople({ people_filters: f.people_filters, company_filters: f.companies_filters, page_size: limit });
  return { demo: false, data: (res.people ?? []).slice(0, limit).map(toPerson) };
}

/**
 * Until accounts and billing are connected the server cannot verify a paid plan,
 * so every launch is held to the Free send cap. Set FRESHLIEN_VERIFIED_BILLING=on
 * only once the plan is read from a verified subscription.
 */
export function serverSendCap(): number {
  return process.env.FRESHLIEN_VERIFIED_BILLING === "on" ? PLANS.scale.sendPerCampaign : PLANS.free.sendPerCampaign;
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

export async function launchCampaign(p: Proposal, requested: number, _messages: ApprovedMessage[] = []): Promise<{ campaignId: string; sending: number; demo: boolean }> {
  const sending = Math.max(1, Math.min(Math.floor(requested) || 1, serverSendCap()));
  const budget = Math.min(Math.max(Math.round(p.dailyBudgetUsd), 1), 100);
  if (!hasExplee()) return { campaignId: `demo-${Date.now()}`, sending, demo: true };

  const projectId = await sendingProject(p);
  const campaign = await explee.createCampaign({
    project_id: projectId,
    name: p.name,
    offer: p.offer || null,
    target_role: p.targetTitles.join(", ") || null,
    target_geography: p.locations.join(", ") || "Worldwide",
    target_company_size: p.companySize && p.companySize !== "any" ? p.companySize : null,
    positive_criteria: p.targetIndustries.length ? p.targetIndustries.map((i) => `Operates in ${i}`) : null,
  }, `fl-${p.name}-${p.searchQuery}`.slice(0, 200));
  await explee.setCampaignBudget(campaign.id, budget).catch(() => { /* budget is managed by autopilot */ });
  // Start = find the leads. Nothing sends until the lead list is approved in FreshLien.
  await explee.startCampaign(campaign.id);
  return { campaignId: String(campaign.id), sending, demo: false };
}

export async function approveCampaign(id: string): Promise<{ demo: boolean }> {
  if (!hasExplee()) return { demo: true };
  await explee.approveCampaign(id);
  return { demo: false };
}

export async function campaignReview(id: string): Promise<Sourced<{ people: Person[]; emails: { to: string; subject: string; body: string }[] }>> {
  if (!hasExplee()) return { demo: true, data: { people: demoPeople("").slice(0, 5), emails: [] } };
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
  if (!hasExplee()) return { demo: true };
  if (action === "pause") await explee.stopCampaign(id);
  else await explee.startCampaign(id);
  return { demo: false };
}

export async function sendReply(campaignId: string, personId: string, body: string): Promise<{ demo: boolean }> {
  if (!hasExplee()) return { demo: true };
  await explee.reply(campaignId, personId, body);
  return { demo: false };
}
