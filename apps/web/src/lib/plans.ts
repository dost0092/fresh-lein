// One source of truth for plans, credits and pricing — used by the site, the app and the server.
//
// The unit is one email. Every account starts with 100 free emails; any payment
// (plan or top-up) unlocks every reply. Emails never expire while the account is open.

export type PlanId = "free" | "starter" | "growth" | "scale";

/** What a customer pays per email, in USD. */
export const PRICE_PER_EMAIL = 0.08;
/** What one email costs us at the sending provider. Server-side math only; never shown. */
export const COST_PER_EMAIL = 0.04;

/** Emails every new account gets, once. */
export const FREE_EMAILS = 100;
/** Replies a free account can open before paying. The rest show what was said, not who. */
export const FREE_REPLIES = 2;

export type PlanDef = {
  id: PlanId;
  name: string;
  /** USD per month. */
  price: number;
  tagline: string;
  /** Emails added each month (one-time 100 on Free). */
  emails: number;
  /** Projects (companies or offers) at once; Infinity = unlimited. */
  projects: number;
  /** Live campaigns per project. */
  campaigns: number;
  features: string[];
  highlight?: boolean;
};

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "100 emails to see it work. No card needed.",
    emails: FREE_EMAILS,
    projects: 1,
    campaigns: 1,
    features: [
      "100 emails, written and sent for you",
      "Read your first 2 replies",
      "Autopilot follow-ups",
      "No card needed",
    ],
  },
  starter: {
    id: "starter",
    name: "Starter",
    price: 40,
    tagline: "For one founder or agent getting started.",
    emails: 500,
    projects: 2,
    campaigns: 3,
    features: [
      "500 emails a month",
      "Every reply unlocked",
      "Drafted answers to every reply",
      "Data Room with verified numbers",
    ],
  },
  growth: {
    id: "growth",
    name: "Growth",
    price: 160,
    tagline: "For a raise or a sales push in full swing.",
    emails: 2000,
    projects: 5,
    campaigns: 10,
    highlight: true,
    features: [
      "2,000 emails a month",
      "5 projects, 10 campaigns each",
      "Hot-lead alerts and CSV export",
      "PDF reports for your board or clients",
    ],
  },
  scale: {
    id: "scale",
    name: "Scale",
    price: 400,
    tagline: "For brokerages, funds and agencies.",
    emails: 5000,
    projects: Infinity,
    campaigns: Infinity,
    features: [
      "5,000 emails a month",
      "Unlimited projects for your clients",
      "API and MCP access",
      "Priority help from a person",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "starter", "growth", "scale"];
export const PAID_PLANS: PlanId[] = ["starter", "growth", "scale"];

/** Extra emails, at the same price per email. Any account can buy them. */
export const TOPUPS = [
  { id: "t500", emails: 500 },
  { id: "t1000", emails: 1000 },
  { id: "t5000", emails: 5000 },
].map((t) => ({ ...t, price: Math.round(t.emails * PRICE_PER_EMAIL) }));
export type TopupId = (typeof TOPUPS)[number]["id"];

export const isPlan = (v: unknown): v is PlanId => typeof v === "string" && (PLAN_ORDER as string[]).includes(v);

/** The cheapest way to send a number of emails a month. */
export function quote(monthlyEmails: number): { plan: PlanDef; extra: number; total: number } {
  if (monthlyEmails <= FREE_EMAILS) return { plan: PLANS.free, extra: 0, total: 0 };
  const options = PAID_PLANS.map((id) => {
    const p = PLANS[id];
    const extra = Math.max(0, monthlyEmails - p.emails);
    return { plan: p, extra, total: p.price + Math.ceil(extra * PRICE_PER_EMAIL) };
  });
  // Every email costs the same on every plan, so totals often tie: then the plan that
  // includes the most of what you asked for wins (fewer extras, more projects).
  return options.reduce((a, b) => (b.total < a.total || (b.total === a.total && b.extra < a.extra) ? b : a));
}

/** USD, without trailing zeros: $40, $0.08. */
export const usd = (n: number) => `$${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2)}`;
