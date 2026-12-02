import "server-only";

// Client for our sending provider (Explee public API), written against its OpenAPI
// spec: https://api.explee.com/public/api/openapi.json
// Explee does everything FreshLien needs: it reads a plain-English brief into search
// filters, finds people and companies worldwide, writes and sends the emails, and
// classifies replies. No other AI provider is required.
// Never show the provider's name to customers — say "our sending provider".

const BASE = "https://api.explee.com/public/api/v1";

export const hasExplee = () => Boolean(process.env.EXPLEE_API_KEY);

async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const key = process.env.EXPLEE_API_KEY;
  if (!key) throw new Error("Sending is not connected yet.");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "X-API-Key": key, "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const text = (await res.text()).slice(0, 300);
    console.error(`[sending provider] ${res.status} ${method} ${path}: ${text}`);
    if (res.status === 402) throw new Error("The outreach balance is empty. Top it up to keep going.");
    if (res.status === 429) throw new Error("Too many requests right now. Try again in a minute.");
    throw new Error(`The sending provider couldn't complete that (${res.status}).`);
  }
  return (await res.json()) as T;
}

// ── Types (the fields FreshLien reads) ──────────────────────

export type CompaniesFilters = {
  definition?: string | null;
  definition_exclude?: string | null;
  geo_include?: string[] | null;
  geo_subdivision?: string[] | null;
  geo_city?: string[] | null;
  size?: { min?: number; max?: number } | null;
  industry_nace_section?: string | null;
  is_b2b?: boolean | null;
  is_saas?: boolean | null;
  is_startup?: boolean | null;
  funding_last_round_stage?: string[] | null;
  [k: string]: unknown;
};
export type PeopleFilters = {
  job_titles?: string[] | null;
  job_titles_exclude?: string | null;
  geo?: string[] | null;
  people_per_company_limit?: number;
  [k: string]: unknown;
};
export type NlFilters = { focus: "companies" | "people"; companies_filters: CompaniesFilters | null; people_filters: PeopleFilters | null };

export type ExpleePerson = {
  first_name?: string | null; last_name?: string | null; title?: string | null; linkedin_url?: string | null; geo?: string | null;
  company_name?: string | null; company_domain?: string | null; company_geo?: string | null; company_city?: string | null; company_industry?: string | null;
};
export type SearchMeta = { total: number; results_count: number; credits_charged: number; remaining_balance: number };

export type ExpleeProject = { id: number; domain: string; status: string; daily_budget_usd: number | null; paused_for_review?: boolean; failure_reason?: string | null };
export type ExpleeCampaign = { id: number; project_id: number; name: string | null; daily_limit_usd: number | null; status: string };
export type CampaignAnalytics = {
  campaign_id: number; status: string; emails_sent: number; total_replies: number; reply_rate_pct: number; hot_leads: number;
  spend_usd: number; daily_budget_usd: number; collected_leads_total: number;
};
export type InboxContact = {
  person_id: string | null; campaign_id: number | null; email: string | null; name: string | null; latest_intent: string | null;
  reply_count: number; latest_reply_at: string | null; latest_sent_at: string | null; needs_reply: boolean; erased?: boolean;
};
export type ThreadMessage = { type: "sent" | "reply"; subject: string | null; body_text: string | null; ts: string | null; intent?: string | null };
export type Thread = { messages: ThreadMessage[]; can_reply: boolean; lead: { name?: string | null; job_title?: string | null; company_name?: string | null; email?: string | null } | null };
export type HotLead = {
  person_id: string; campaign_id: number; name: string | null; email: string | null; job_title: string | null; company_name: string | null;
  linkedin_url: string | null; country: string | null; why_hot: string | null; became_hot_at: string | null; replied_at: string | null; erased?: boolean;
};
export type PreviewEmail = { lead_first_name?: string | null; lead_last_name?: string | null; lead_company?: string | null; subject?: string | null; body?: string | null; sender_name?: string | null; error?: string | null };
export type CollectedLead = { name?: string | null; first_name?: string | null; last_name?: string | null; job_title?: string | null; title?: string | null; company_name?: string | null; linkedin_url?: string | null; country?: string | null };

export type CampaignCreate = {
  project_id: number; name: string; offer?: string | null; customer_problem?: string | null; target_role?: string | null;
  target_geography?: string | null; target_company_size?: string | null; positive_criteria?: string[] | null; example_clients?: string[] | null;
};

// ── Endpoints ───────────────────────────────────────────────

export const explee = {
  // Search
  companiesByDomains: (domains: string[]) =>
    call<{ companies: { domain?: string | null; name?: string | null; description?: string | null; industry?: string | null; geo?: string | null; size?: string | null; funding_last_round_stage?: string | null }[] }>("POST", "/search/companies-by-domains", { domains }),
  nlToFilters: (query: string) => call<NlFilters>("POST", "/search/nl-to-filters", { query }),
  searchPeople: (payload: { people_filters?: PeopleFilters | null; company_filters?: CompaniesFilters | null; page?: number; page_size?: number }) =>
    call<{ people: ExpleePerson[]; meta: SearchMeta }>("POST", "/search/people", payload),

  // Projects
  listProjects: () => call<{ projects: ExpleeProject[] }>("GET", "/autogtm/projects"),
  getProject: (id: number) => call<ExpleeProject>("GET", `/autogtm/projects/${id}`),
  createProject: (payload: { domain?: string; no_website?: { business: string; customer?: string; geo?: string }; sender_name?: string }) =>
    call<ExpleeProject>("POST", "/autogtm/projects", payload),

  // Campaigns
  listCampaigns: () => call<{ campaigns: ExpleeCampaign[] }>("GET", "/autogtm/campaigns"),
  createCampaign: (payload: CampaignCreate, idempotencyKey: string) =>
    call<ExpleeCampaign>("POST", "/autogtm/campaigns", payload, { "Idempotency-Key": idempotencyKey }),
  startCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/start`),
  stopCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/stop`),
  approveCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/approve`),
  setCampaignBudget: (id: string | number, dailyUsd: number) => call<unknown>("PATCH", `/autogtm/campaigns/${id}/budget`, { daily_limit_usd: dailyUsd }),
  campaignAnalytics: (id: string | number, period: "today" | "7d" | "30d" | "all" = "all") =>
    call<CampaignAnalytics>("GET", `/autogtm/campaigns/${id}/analytics?period=${period}`),
  previewEmail: (id: string | number) => call<{ emails: PreviewEmail[] }>("GET", `/autogtm/campaigns/${id}/my-copy/preview`),
  collectedLeads: (id: string | number, limit = 20) => call<{ data: CollectedLead[] }>("GET", `/autogtm/campaigns/${id}/collected-leads?limit=${limit}`),

  // Inbox
  campaignInbox: (id: string | number, limit = 50) => call<{ contacts: InboxContact[] }>("GET", `/autogtm/campaigns/${id}/inbox?limit=${limit}`),
  thread: (campaignId: string | number, personId: string) => call<Thread>("GET", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}`),
  reply: (campaignId: string | number, personId: string, bodyText: string) =>
    call<{ ok: boolean }>("POST", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/reply`, { body_text: bodyText }),
  hotLeads: (limit = 100) => call<{ leads: HotLead[] }>("GET", `/autogtm/hot-leads?limit=${limit}`),
};

export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback);
export const num = (v: unknown, fallback = 0) => (typeof v === "number" ? v : Number(v) || fallback);
