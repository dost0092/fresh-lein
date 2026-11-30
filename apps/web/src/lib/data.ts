import "server-only";

import { explee, hasExplee, num, pickArray, str } from "./explee";
import { demoAnalytics, demoCampaigns, demoLeads, demoPeople, demoReplies } from "./demo";
import { PLANS } from "./plans";
import type { Analytics, Campaign, CampaignStatus, Lead, Person, Proposal, Reply, Sourced } from "./types";

// Every getter returns real data when the sending provider is connected,
// and labelled demo data otherwise.

function toStatus(v: unknown): CampaignStatus {
  const s = str(v).toLowerCase();
  if (/(run|active|live|sending|search)/.test(s)) return "active";
  if (/pause/.test(s)) return "paused";
  if (/(stop|end|complete|archiv)/.test(s)) return "stopped";
  if (/(fail|error)/.test(s)) return "failed";
  if (/(start|launch|prepar|setup)/.test(s)) return "launching";
  return "draft";
}

export async function getCampaigns(): Promise<Sourced<Campaign[]>> {
  if (!hasExplee()) return { data: demoCampaigns, demo: true };
  const rows = pickArray(await explee.listCampaigns());
  return {
    demo: false,
    data: rows.map((r) => ({
      id: str(r.id ?? r.campaign_id),
      name: str(r.name ?? r.title, "Untitled campaign"),
      status: toStatus(r.status ?? r.state),
      dailyBudgetUsd: r.daily_budget_usd !== undefined ? num(r.daily_budget_usd) : r.budget !== undefined ? num(r.budget) : undefined,
      contacted: num(r.contacted ?? r.sent ?? r.emails_sent),
      replies: num(r.replies ?? r.replied),
      interested: num(r.interested ?? r.positive_replies),
      createdAt: str(r.created_at) || undefined,
    })),
  };
}

export async function getReplies(): Promise<Sourced<Reply[]>> {
  if (!hasExplee()) return { data: demoReplies, demo: true };
  const campaigns = (await getCampaigns()).data;
  const all: Reply[] = [];
  for (const c of campaigns) {
    const msgs = pickArray(await explee.campaignInbox(c.id).catch(() => []));
    for (const m of msgs) {
      const body = str(m.body ?? m.text ?? m.content);
      all.push({
        id: str(m.id ?? m.message_id ?? `${c.id}-${all.length}`),
        campaignId: c.id,
        campaignName: c.name,
        personId: str(m.person_id ?? m.contact_id ?? m.id),
        name: str(m.name ?? m.from_name ?? m.person_name, "Unknown"),
        title: str(m.title) || undefined,
        company: str(m.company ?? m.company_name) || undefined,
        email: str(m.email ?? m.from_email) || undefined,
        sentiment: (["interested", "question", "not_now", "unsubscribe"].includes(str(m.sentiment)) ? str(m.sentiment) : "other") as Reply["sentiment"],
        snippet: body.slice(0, 140),
        body,
        receivedAt: str(m.received_at ?? m.created_at, new Date().toISOString()),
      });
    }
  }
  all.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
  return { data: all, demo: false };
}

export async function getLeads(): Promise<Sourced<Lead[]>> {
  if (!hasExplee()) return { data: demoLeads, demo: true };
  const rows = pickArray(await explee.hotLeads());
  return {
    demo: false,
    data: rows.map((r, i) => ({
      id: str(r.id ?? i),
      name: str(r.name ?? r.person_name, "Unknown"),
      title: str(r.title) || undefined,
      company: str(r.company ?? r.company_name) || undefined,
      email: str(r.email) || undefined,
      campaignName: str(r.campaign_name ?? r.campaign, ""),
      status: "interested",
      lastActivity: str(r.updated_at ?? r.created_at, new Date().toISOString()),
    })),
  };
}

export async function getAnalytics(): Promise<Sourced<Analytics>> {
  if (!hasExplee()) return { data: demoAnalytics, demo: true };
  const campaigns = (await getCampaigns()).data;
  const contacted = campaigns.reduce((a, c) => a + c.contacted, 0);
  const replied = campaigns.reduce((a, c) => a + c.replies, 0);
  const interested = campaigns.reduce((a, c) => a + c.interested, 0);
  // TODO: pull delivered/opened/spend and daily series from campaign analytics endpoints.
  return { demo: false, data: { contacted, delivered: contacted, opened: 0, replied, interested, spendUsd: 0, daily: [] } };
}

export async function searchPeople(query: string, limit = 10): Promise<Sourced<Person[]>> {
  if (!hasExplee()) return { data: demoPeople(query).slice(0, limit), demo: true };
  const filters = await explee.nlToFilters(query);
  const rows = pickArray(await explee.searchPeople({ ...filters, limit }));
  return {
    demo: false,
    data: rows.slice(0, limit).map((r) => ({
      name: str(r.full_name ?? r.name, "Unknown"),
      title: str(r.title ?? r.job_title) || undefined,
      company: str(r.company_name ?? r.company) || undefined,
      location: str(r.location ?? r.country) || undefined,
      linkedin: str(r.linkedin_url) || undefined,
      email: str(r.email ?? r.work_email) || undefined,
    })),
  };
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

export async function launchCampaign(p: Proposal, requested: number, messages: ApprovedMessage[] = []): Promise<{ campaignId: string; sending: number; demo: boolean }> {
  const sending = Math.max(1, Math.min(Math.floor(requested) || 1, serverSendCap()));
  const budget = Math.min(Math.max(p.dailyBudgetUsd, 1), 100);
  if (!hasExplee()) return { campaignId: `demo-${Date.now()}`, sending, demo: true };
  const project = await explee.createProject({ name: p.name });
  await explee.setProjectBudget(project.id, { daily_budget_usd: budget });
  const campaign = await explee.createCampaign({
    project_id: project.id,
    name: p.name,
    query: p.searchQuery,
    titles: p.targetTitles,
    industries: p.targetIndustries,
    locations: p.locations,
    max_contacts: sending, // TODO: confirm the provider's field for a contact cap.
    // TODO: confirm field names. Approved, per-person first emails from the canvas
    // (capped server-side like everything else) and the verified Deal Room link.
    ...(messages.length ? { contacts: messages.slice(0, sending).map((m) => ({ name: m.name, company: m.company, email: m.email, linkedin_url: m.linkedin, first_email: { subject: m.subject, body: m.body } })) } : {}),
    ...(p.dealRoomUrl ? { context_links: [p.dealRoomUrl] } : {}),
  });
  await explee.startCampaign(campaign.id);
  return { campaignId: campaign.id, sending, demo: false };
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
