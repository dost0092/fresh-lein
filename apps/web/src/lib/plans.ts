// One source of truth for plans, limits and pricing — used by the site, the app and the server.

export type PlanId = "free" | "pro" | "scale";

export type PlanDef = {
  id: PlanId;
  name: string;
  price: number; // USD / month
  tagline: string;
  /** People the agent finds and shows per campaign. */
  findPerCampaign: number;
  /** Emails actually sent per campaign. */
  sendPerCampaign: number;
  /** Emails included per month across campaigns. */
  monthlyEmails: number;
  campaigns: number; // active at once; Infinity = unlimited
  features: string[];
};

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    tagline: "See it work before you pay a cent.",
    findPerCampaign: 100,
    sendPerCampaign: 5,
    monthlyEmails: 5,
    campaigns: 1,
    features: [
      "Agent finds 100 people who fit",
      "Emails the best 5 for real",
      "Replies in your inbox",
      "CSV export of your list",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 129,
    tagline: "For founders and dealmakers in motion.",
    findPerCampaign: 2000,
    sendPerCampaign: 2000,
    monthlyEmails: 2000,
    campaigns: 5,
    features: [
      "2,000 emails / month included",
      "5 live campaigns",
      "Automatic follow-ups",
      "AI-drafted replies",
      "PDF reports & sheet exports",
      "Integrations + MCP access",
    ],
  },
  scale: {
    id: "scale",
    name: "Scale",
    price: 399,
    tagline: "For teams, agencies and many clients.",
    findPerCampaign: 10000,
    sendPerCampaign: 10000,
    monthlyEmails: 10000,
    campaigns: Infinity,
    features: [
      "10,000 emails / month included",
      "Unlimited campaigns",
      "Client workspaces",
      "Team seats & roles",
      "Webhooks & API",
      "Priority support",
    ],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro", "scale"];

/** Extra emails beyond the monthly allowance, per 1,000. */
export const OVERAGE_PER_1000 = 25;

/** Recommends a plan for a monthly email volume and prices any overage. */
export function quote(monthlyEmails: number): { plan: PlanDef; overage: number; total: number } {
  if (monthlyEmails <= PLANS.free.monthlyEmails) return { plan: PLANS.free, overage: 0, total: 0 };
  const pro = PLANS.pro;
  const scale = PLANS.scale;
  const proExtra = Math.max(0, monthlyEmails - pro.monthlyEmails);
  const proTotal = pro.price + Math.ceil(proExtra / 1000) * OVERAGE_PER_1000;
  const scaleExtra = Math.max(0, monthlyEmails - scale.monthlyEmails);
  const scaleTotal = scale.price + Math.ceil(scaleExtra / 1000) * OVERAGE_PER_1000;
  return proTotal <= scaleTotal
    ? { plan: pro, overage: proTotal - pro.price, total: proTotal }
    : { plan: scale, overage: scaleTotal - scale.price, total: scaleTotal };
}

/** How a campaign's requested volume splits on a plan: emailed now vs. waiting for an upgrade. */
export function split(plan: PlanId, requested: number) {
  const send = Math.min(requested, PLANS[plan].sendPerCampaign);
  return { send, locked: Math.max(0, requested - send) };
}

/** The largest volume someone can pick on the slider for a plan (free users can pick up to 100 to see the list). */
export function maxVolume(plan: PlanId) {
  return plan === "free" ? PLANS.free.findPerCampaign : PLANS[plan].sendPerCampaign;
}
