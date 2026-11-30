import "server-only";

// Client for our sending provider (Explee Auto-GTM public API).
// Reference: https://api.explee.com/public/api/docs
// Never show the provider's name to customers — say "our sending provider".
// TODO: confirm each request body against the OpenAPI spec once an API key is available.

const BASE = "https://api.explee.com/public/api/v1";

export const hasExplee = () => Boolean(process.env.EXPLEE_API_KEY);

async function call<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const key = process.env.EXPLEE_API_KEY;
  if (!key) throw new Error("Sending provider is not connected (EXPLEE_API_KEY missing).");
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "X-API-Key": key, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Sending provider error ${res.status} on ${method} ${path}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

export const explee = {
  // Search
  nlToFilters: (query: string) => call<Record<string, unknown>>("POST", "/search/nl-to-filters", { query }),
  searchPeople: (payload: Record<string, unknown>) => call<unknown>("POST", "/search/people", payload),

  // Projects & campaigns
  listProjects: () => call<unknown>("GET", "/autogtm/projects"),
  createProject: (payload: Record<string, unknown>) => call<{ id: string }>("POST", "/autogtm/projects", payload),
  setProjectBudget: (projectId: string, payload: Record<string, unknown>) =>
    call<unknown>("POST", `/autogtm/projects/${projectId}/budget`, payload),
  listCampaigns: () => call<unknown>("GET", "/autogtm/campaigns"),
  getCampaign: (id: string) => call<unknown>("GET", `/autogtm/campaigns/${id}`),
  createCampaign: (payload: Record<string, unknown>) => call<{ id: string }>("POST", "/autogtm/campaigns", payload),
  startCampaign: (id: string) => call<unknown>("POST", `/autogtm/campaigns/${id}/start`),
  stopCampaign: (id: string) => call<unknown>("POST", `/autogtm/campaigns/${id}/stop`),
  setCampaignBudget: (id: string, payload: Record<string, unknown>) => call<unknown>("POST", `/autogtm/campaigns/${id}/budget`, payload),
  campaignAnalytics: (id: string) => call<unknown>("GET", `/autogtm/campaigns/${id}/analytics`),

  // Inbox
  campaignInbox: (id: string) => call<unknown>("GET", `/autogtm/campaigns/${id}/inbox`),
  reply: (campaignId: string, personId: string, body: string) =>
    call<unknown>("POST", `/autogtm/campaigns/${campaignId}/inbox/${personId}`, { body }),
  hotLeads: () => call<unknown>("GET", "/autogtm/hot-leads"),
};

// Provider responses vary in envelope; find the first array.
export function pickArray(x: unknown): Record<string, unknown>[] {
  if (Array.isArray(x)) return x as Record<string, unknown>[];
  if (x && typeof x === "object") {
    for (const k of ["items", "data", "results", "campaigns", "projects", "people", "messages", "leads"]) {
      const v = (x as Record<string, unknown>)[k];
      if (Array.isArray(v)) return v as Record<string, unknown>[];
    }
  }
  return [];
}

export const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : typeof v === "number" ? String(v) : fallback);
export const num = (v: unknown, fallback = 0) => (typeof v === "number" ? v : Number(v) || fallback);
