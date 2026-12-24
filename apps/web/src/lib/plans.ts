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
    price: 150,
    tagline: "One founder or agent, one list at a time.",
    emails: 1875,
    projects: 2,
    campaigns: 3,
    features: [
      "Every reply unlocked, with an answer drafted",
      "2 projects, 3 campaigns each",
      "Data Room and deck builder",
    ],
  },
  growth: {
    id: "growth",
    name: "Growth",
    price: 300,
    tagline: "A raise or a sales push in full swing.",
    emails: 3750,
    projects: 5,
    campaigns: 10,
    highlight: true,
    features: [
      "Everything in Starter",
      "5 projects, 10 campaigns each",
      "PDF reports for your board or clients",
    ],
  },
  scale: {
    id: "scale",
    name: "Scale",
    price: 500,
    tagline: "Brokerages, funds and agencies.",
    emails: 6250,
    projects: Infinity,
    campaigns: Infinity,
    features: [
      "Everything in Growth",
      "Unlimited projects and campaigns",
      "First in line when you need help",
    ],
  },
};

/** Above the largest plan: agreed on a call, at the same price per email or better. */
export const CUSTOM = {
  name: "Custom",
  tagline: `More than ${PLANS.scale.emails.toLocaleString("en-US")} emails a month, or several teams.`,
  features: ["Everything in Scale", "Volume, senders and countries set with you", "Pay by invoice"],
};

/** People a month's emails reach when each gets a first email and two follow-ups. */
export const peopleFor = (emails: number) => Math.floor(emails / 3);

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

/** What an invoice bought. Subscriptions carry their own number, so changing a plan here never
 *  changes what an older subscriber gets; the oldest ones are worked out from the list price. */
export const emailsFor = (metaEmails: unknown, subtotalCents: number) => {
  const stated = Math.floor(Number(metaEmails));
  return stated > 0 ? stated : Math.max(0, Math.round(subtotalCents / (PRICE_PER_EMAIL * 100)));
};

/** USD, without trailing zeros: $150, $0.08. */
export const usd = (n: number) => `$${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toFixed(2)}`;
