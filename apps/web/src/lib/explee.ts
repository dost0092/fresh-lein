import "server-only";

// Client for our sending provider (Explee public API), written against its OpenAPI
// spec: https://api.explee.com/public/api/openapi.json
// Explee does everything FreshLien needs: it reads a plain-English brief into search
// filters, finds people and companies worldwide, writes and sends the emails, and
// classifies replies. No other AI provider is required.
// Never show the provider's name to customers — say "our sending provider".

const BASE = "https://api.explee.com/public/api/v1";

function apiKey() {
  return (process.env.EXPLEE_API_KEY || "").trim().replace(/^(['"])(.*)\1$/, "$2").trim();
}
export const hasExplee = () => Boolean(apiKey());

/** A refused provider call, with its HTTP status so callers can react (409 = not allowed right now). */
export class ProviderError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const key = apiKey();
  if (!key) throw new Error("Sending is not connected yet.");
  const res = await fetch(`${BASE}${path}`, {
    method,
    ...(path.startsWith("/search/") ? { signal: AbortSignal.timeout(14000), redirect: "error" as const }
      // It writes and checks a sample email before it answers.
      : method === "PATCH" && body && typeof body === "object" && "instructions" in body ? { signal: AbortSignal.timeout(90_000) } : {}),
    headers: { "X-API-Key": key, "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    console.error("[sending provider]", res.status, method, path.split("?")[0]);
    if (res.status === 402) throw new ProviderError("The outreach balance is empty. Top it up to keep going.", 402);
    if (res.status === 429) throw new ProviderError("Too many requests right now. Try again in a minute.", 429);
    throw new ProviderError(`The sending provider couldn't complete that (${res.status}).`, res.status);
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
  campaign_id: number; status: string; status_reason?: string | null; emails_sent: number; total_replies: number; reply_rate_pct: number; hot_leads: number;
  spend_usd: number; daily_budget_usd: number; collected_leads_total: number;
};
export type InboxContact = {
  person_id: string | null; campaign_id: number | null; email: string | null; name: string | null; latest_intent: string | null;
  reply_count: number; latest_reply_at: string | null; latest_sent_at: string | null; needs_reply: boolean; erased?: boolean; lead_status?: string | null;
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
  target_geography?: string | null; target_company_size?: string | null; positive_criteria?: string[] | null; negative_criteria?: string[] | null; example_clients?: string[] | null;
};

/** Who a campaign looks for and what its emails are written from. */
export type CampaignDefinition = { id: number; instructions?: string; followup_instructions?: string; language?: string };
export type CompanyProfile = { company_name: string; description: string; industry: string; country: string; city: string; competitors: string[] };
export type ReplyFact = { id: string; type: string; title: string; content: string };

export type ExpleeCompany = {
  domain?: string | null; name?: string | null; description?: string | null; industry?: string | null; geo?: string | null; geo_city?: string | null;
  size?: string | null; founded?: number | null; funding_last_round_stage?: string | null; linkedin_url?: string | null; url?: string | null;
};
export type Billing = { billing_mode: string; balance_usd: number; prepaid_balance_usd: number; send_status: "ok" | "no_card" | "no_funds"; email_price_usd: number; spent_today_usd: number; daily_budget_usd: number };
export type UsageDay = { date: string; emails_sent: number; linkedin_touches: number; spend_usd: number };
export type Usage = { days: UsageDay[]; total_emails_sent: number; total_spend_usd: number };
export type StepPerformance = { step: number; emails_sent: number; replies: number; hot_replies: number; reply_rate_pct?: number | null };
export type Copy = { mode: "instructions" | "my_copy"; subject: string; body: string; warnings?: string[] | null; source: "project" | "campaign" };
export type Mailbox = { email: string; domain: string; kind: "own" | "shared"; status: string; from_name?: string | null; daily_limit?: number | null; emails_sent_14d?: number | null; ready_on?: string | null };
export type Mailboxes = { project_id: number; sender_name: string; shared: { days: number; mailboxes?: number | null; domains?: number | null; emails_sent?: number | null; capped: boolean }; data: Mailbox[] };
export type Webhook = { id: string; project_id: number; url: string; events: string[]; created_at: string; secret?: string };
export type Autopilot = { project_id: number; autopilot_enabled: boolean; auto_reply_enabled: boolean; auto_reply_delay_minutes: number; reply_cc_emails: string[] };
export type SendState = {
  campaign_id: number; project_id: number; state: string; sending_now: boolean; message: string;
  next_action?: { action?: string | null; label?: string | null; [k: string]: unknown } | null;
  today?: { emails_sent?: number; emails_queued?: number; spend_usd?: number; daily_budget_usd?: number; next_send_at?: string | null; [k: string]: unknown } | null;
  schedule_resumes_on?: string | null; allowed_actions: string[];
};
export const LEAD_STATUSES = ["Hot", "Demo", "Call booked", "Won", "Lost", "Unqualified"] as const;

// ── Endpoints ───────────────────────────────────────────────

export const explee = {
  // Search
  companiesByDomains: (domains: string[]) =>
    call<{ companies: { domain?: string | null; name?: string | null; description?: string | null; industry?: string | null; geo?: string | null; size?: string | null; funding_last_round_stage?: string | null }[] }>("POST", "/search/companies-by-domains", { domains }),
  nlToFilters: (query: string) => call<NlFilters>("POST", "/search/nl-to-filters", { query }),
  searchCompanies: (filters: CompaniesFilters, page_size = 10) =>
    call<{ companies: ExpleeCompany[]; meta: SearchMeta }>("POST", "/search/companies", { filters, page_size }),
  searchPeople: (payload: { people_filters?: PeopleFilters | null; company_filters?: CompaniesFilters | null; page?: number; page_size?: number }) =>
    call<{ people: ExpleePerson[]; meta: SearchMeta }>("POST", "/search/people", payload),

  // Enrichment
  findEmail: (first_name: string, last_name: string, company_domain: string) =>
    call<{ email?: string | null; email_status?: string | null; meta: { credits_charged: number; remaining_balance: number } }>("POST", "/enrich/email", { first_name, last_name, company_domain }),
  findPhone: (linkedin_url: string) =>
    call<{ phone?: string | null; meta: { credits_charged: number; remaining_balance: number } }>("POST", "/enrich/phone", { linkedin_url }),

  // Projects
  listProjects: () => call<{ projects: ExpleeProject[] }>("GET", "/autogtm/projects"),
  getProject: (id: number) => call<ExpleeProject>("GET", `/autogtm/projects/${id}`),
  createProject: (payload: { domain?: string; no_website?: { business: string; customer?: string; geo?: string }; sender_name?: string }) =>
    call<ExpleeProject>("POST", "/autogtm/projects", payload),

  senderName: (projectId: number) => call<{ sender_name: string }>("GET", `/autogtm/projects/${projectId}/sender-name`),
  setSenderName: (projectId: number, sender_name: string) => call<{ sender_name: string }>("PUT", `/autogtm/projects/${projectId}/sender-name`, { sender_name }),
  mailboxes: (projectId: number) => call<Mailboxes>("GET", `/autogtm/projects/${projectId}/mailboxes`),

  // Project controls: who runs the campaigns, AI auto-replies, reply CC, budget.
  autopilot: (projectId: number) => call<Autopilot>("GET", `/autogtm/projects/${projectId}/autopilot`),
  setAutopilot: (projectId: number, patch: Partial<Pick<Autopilot, "autopilot_enabled" | "auto_reply_enabled" | "auto_reply_delay_minutes" | "reply_cc_emails">>) =>
    call<Autopilot>("PATCH", `/autogtm/projects/${projectId}/autopilot`, patch),
  projectBudget: (projectId: number) => call<{ project_id: number; daily_budget_usd: number | null }>("GET", `/autogtm/projects/${projectId}/budget`),
  setProjectBudget: (projectId: number, dailyUsd: number) => call<{ project_id: number; daily_budget_usd: number | null }>("PATCH", `/autogtm/projects/${projectId}/budget`, { daily_budget_usd: Math.round(dailyUsd) }),

  // What the provider knows about the company: read by every search and every email
  companyProfile: (projectId: number) => call<CompanyProfile>("GET", `/autogtm/projects/${projectId}/company`),
  setCompanyProfile: (projectId: number, patch: Partial<CompanyProfile>) => call<CompanyProfile>("PATCH", `/autogtm/projects/${projectId}/company`, patch),
  replyFacts: (projectId: number) => call<{ data: ReplyFact[] }>("GET", `/autogtm/projects/${projectId}/reply-facts`),
  addReplyFact: (projectId: number, fact: Omit<ReplyFact, "id">) => call<ReplyFact>("POST", `/autogtm/projects/${projectId}/reply-facts`, fact),
  setFollowUps: (projectId: number, followups: { max_touches: number; delay_days: number }) => call<unknown>("PATCH", `/autogtm/projects/${projectId}/email-sequence`, { followups }),

  // Campaigns
  listCampaigns: (projectId?: number) => call<{ campaigns: ExpleeCampaign[] }>("GET", `/autogtm/campaigns${projectId ? `?project_id=${projectId}` : ""}`),
  campaignStatus: (id: string | number) => call<SendState>("GET", `/autogtm/campaigns/${id}/status`),
  createCampaign: (payload: CampaignCreate, idempotencyKey: string) =>
    call<ExpleeCampaign>("POST", "/autogtm/campaigns", payload, { "Idempotency-Key": idempotencyKey }),
  startCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/start`),
  stopCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/stop`),
  approveCampaign: (id: string | number) => call<unknown>("POST", `/autogtm/campaigns/${id}/approve`),
  setCampaignBudget: (id: string | number, dailyUsd: number) => call<unknown>("PATCH", `/autogtm/campaigns/${id}/budget`, { daily_limit_usd: dailyUsd }),
  campaignAnalytics: (id: string | number, period: "today" | "7d" | "30d" | "all" = "all") =>
    call<CampaignAnalytics>("GET", `/autogtm/campaigns/${id}/analytics?period=${period}`),
  archiveCampaign: (id: string | number) => call<{ accepted: boolean }>("POST", `/autogtm/campaigns/${id}/archive`),
  emailPerformance: (id: string | number, period: "today" | "7d" | "30d" | "all" = "all") =>
    call<{ steps: StepPerformance[] }>("GET", `/autogtm/campaigns/${id}/emails/performance?period=${period}`),
  getCopy: (id: string | number) => call<Copy>("GET", `/autogtm/campaigns/${id}/my-copy`),
  updateCopy: (id: string | number, copy: { subject?: string; body?: string; mode?: "instructions" | "my_copy" }) => call<Copy>("PATCH", `/autogtm/campaigns/${id}/my-copy`, copy),
  /** A campaign that has never had its own first email follows the project's until this is called. */
  ownCopy: (id: string | number) => call<Copy>("PUT", `/autogtm/campaigns/${id}/my-copy/source`, { source: "campaign" }),
  getCampaign: (id: string | number) => call<CampaignDefinition>("GET", `/autogtm/campaigns/${id}`),
  /** The briefs its emails are written from. The provider checks each one first, which can take over a minute. */
  setWriting: (id: string | number, patch: { instructions?: string; followup_instructions?: string; language?: string }) => call<CampaignDefinition>("PATCH", `/autogtm/campaigns/${id}`, patch),
  previewEmail: (id: string | number) => call<{ emails: PreviewEmail[] }>("GET", `/autogtm/campaigns/${id}/my-copy/preview`),
  collectedLeads: (id: string | number, limit = 20) => call<{ data: CollectedLead[] }>("GET", `/autogtm/campaigns/${id}/collected-leads?limit=${limit}`),

  // Inbox
  campaignInbox: (id: string | number, limit = 50) => call<{ contacts: InboxContact[] }>("GET", `/autogtm/campaigns/${id}/inbox?limit=${limit}`),
  thread: (campaignId: string | number, personId: string) => call<Thread>("GET", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}`),
  reply: (campaignId: string | number, personId: string, bodyText: string) =>
    call<{ ok: boolean }>("POST", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/reply`, { body_text: bodyText }),
  leadNote: (campaignId: string | number, personId: string) => call<{ note?: string | null }>("GET", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/note`),
  setLeadNote: (campaignId: string | number, personId: string, note: string) =>
    call<{ note?: string | null }>("POST", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/note`, { note }),
  setLeadStatus: (campaignId: string | number, personId: string, status: string | null) =>
    call<{ status?: string | null }>("POST", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/status`, { status }),
  markReplied: (campaignId: string | number, personId: string) =>
    call<unknown>("POST", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/mark-replied`),
  hotLeads: (limit = 100) => call<{ leads: HotLead[] }>("GET", `/autogtm/hot-leads?limit=${limit}`),

  // Do-not-contact
  suppressPeople: (people: { email?: string; first_name?: string; last_name?: string; linkedin_url?: string; company_domain?: string }[]) =>
    call<{ list: string; added: number; skipped: number }>("POST", "/autogtm/suppress-list/people", { people, list: "FreshLien" }),
  suppressCompanies: (domains: string[]) =>
    call<{ list: string; added: number; skipped: number }>("POST", "/autogtm/suppress-list/companies", { domains, list: "FreshLien" }),

  suppressedCompanyLists: () => call<{ lists: { list: string }[] }>("GET", "/autogtm/suppress-list/companies"),
  suppressCompanyList: (domains: string[], list: string) =>
    call<{ list: string; added: number }>("POST", "/autogtm/suppress-list/companies", { domains, list }),

  // The link an answer offers for a call
  setBookingLink: (projectId: number, url: string) => call<{ url: string }>("PUT", `/autogtm/projects/${projectId}/booking-link`, { url }),

  // The suggested answer in one conversation
  replyDraft: (campaignId: string | number, personId: string) =>
    call<{ body_text: string; subject: string }>("GET", `/autogtm/campaigns/${campaignId}/inbox/${encodeURIComponent(personId)}/reply-draft`),

  // Balance and spend
  billing: () => call<Billing>("GET", "/autogtm/billing"),
  usage: (days = 30) => call<Usage>("GET", `/autogtm/billing/usage?days=${days}`),

  // Live events
  listWebhooks: (projectId: number) => call<{ webhooks: Webhook[] }>("GET", `/autogtm/webhooks?project_id=${projectId}`),
  addWebhook: (project_id: number, url: string, events: string[]) => call<Webhook & { secret: string }>("POST", "/autogtm/webhooks", { project_id, url, events }),
};

export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback);
export const num = (v: unknown, fallback = 0) => (typeof v === "number" ? v : Number(v) || fallback);
