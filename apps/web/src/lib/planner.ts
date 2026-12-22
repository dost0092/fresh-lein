import { starters } from "./starters";
import { isVoice, voiceAudience, voiceSteps } from "./voice";
import "server-only";

import { productDomain } from "./productDomain";
import { explee, hasExplee, ProviderError, type CompaniesFilters, type PeopleFilters } from "./explee";
import { toPerson } from "./data";
import { countryName, findMarket } from "./markets";
import type { Goal, Person, Proposal, Vertical } from "./types";

// The autopilot planner: a website (or one sentence) and a goal in, a campaign plan out.
// Each playbook is the audience that answers that goal, written as a search the sending
// provider understands. The user sees the plan and real matches before anything starts.

export type Playbook = "raise" | "re_buyers" | "re_partners" | "customers" | "partners";

export const PLAYBOOKS: Record<Playbook, { goal: Goal; vertical: Vertical; label: string }> = {
  raise: { goal: "investors", vertical: "fundraising", label: "Raise money" },
  re_buyers: { goal: "buyers", vertical: "real_estate", label: "Find property buyers & investors" },
  re_partners: { goal: "partners", vertical: "real_estate", label: "Find brokers & channel partners" },
  customers: { goal: "customers", vertical: "sales", label: "Find customers" },
  partners: { goal: "partners", vertical: "partners", label: "Find partners" },
};

export type PlanInput = { b2b?: { companies: string; titles: string[] }; segment?: { query: string; titles: string[]; summary: string }; companyName?: string; summary?: string; playbook: Playbook; website?: string; description?: string; market?: string; stage?: string };
export type Plan = { company: string; oneLiner: string; sector: string; proposal: Proposal; people: Person[]; total: number };

export class NeedsBrief extends Error {}

// A website lookup supplies public company data. Avoid quoting snippets cut
// through a word in the review or the draft.
function shortProfile(text: string): string {
  const line = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/)[0];
  return line.length <= 200 ? line : line.slice(0, 198).replace(/\s+\S*$/, "") + "…";
}

const TITLES: Record<Playbook, string[]> = {
  raise: ["Partner", "Managing Partner", "General Partner", "Principal", "Angel Investor"],
  re_buyers: ["Family Office Principal", "Chief Investment Officer", "Head of Real Estate", "Private Wealth Manager", "Real Estate Investor"],
  re_partners: ["Founder", "Managing Director", "Director of International Sales", "Head of Sales", "Owner"],
  customers: ["Founder", "CEO", "Head of Operations", "Head of Sales"],
  partners: ["Head of Partnerships", "Business Development Director", "Managing Director"],
};

/** The default market for each playbook when the user doesn't pick one. */
const DEFAULT_MARKET: Record<Playbook, string> = { raise: "US", re_buyers: "gcc", re_partners: "IN", customers: "US", partners: "US" };

function searchFor(p: Playbook, sector: string, where: string, stage: string, about: string): string {
  switch (p) {
    case "raise":
      return `Partners at ${stage || "pre-seed and seed"} venture funds and active angel investors who invest in ${sector ? sector + " " : ""}startups, based in ${where}. Company and outreach context: ${about}`;
    case "re_buyers":
      return `Family office principals, private wealth managers and real estate investment directors who buy residential and commercial property, based in ${where}`;
    case "re_partners":
      return `Founders and directors of real estate brokerages and property consultancies that sell overseas property to their clients, based in ${where}`;
    case "partners":
      return `Heads of partnerships and business development at companies that serve the same customers as ${about || sector}, based in ${where}`;
    default:
      return about ? `Decision makers at companies who would buy: ${about}. Based in ${where}` : `Founders and heads of operations at ${sector} companies in ${where}`;
  }
}

const EMAIL_PLAN: Record<Playbook, Proposal["emailPlan"]> = {
  raise: [
    { day: 0, angle: "Why this investor fits, one line of traction, ask to see the deck" },
    { day: 4, angle: "One new proof point, link to verified numbers" },
    { day: 10, angle: "Short close-the-loop" },
  ],
  re_buyers: [
    { day: 0, angle: "The project in one line, why it fits their portfolio, offer floor plans" },
    { day: 4, angle: "Payment plan or yield, one concrete number" },
    { day: 10, angle: "Polite close-the-loop" },
  ],
  re_partners: [
    { day: 0, angle: "Commission and inventory their clients ask for, offer a short call" },
    { day: 4, angle: "One project their buyers would like, with the numbers" },
    { day: 10, angle: "Close the loop" },
  ],
  customers: [
    { day: 0, angle: "The problem they likely have, one line on how you solve it, yes/no question" },
    { day: 3, angle: "Offer a relevant example without assuming past results" },
    { day: 8, angle: "Close the loop" },
  ],
  partners: [
    { day: 0, angle: "Why your clients overlap, what's in it for them" },
    { day: 4, angle: "One example of a partnership like this working" },
    { day: 10, angle: "Close the loop" },
  ],
};

export async function planCampaign(input: PlanInput): Promise<Plan> {
  if (!hasExplee()) throw new Error("Sending isn't connected on the server yet.");
  const book = PLAYBOOKS[input.playbook] ?? PLAYBOOKS.customers;
  const domain = productDomain(input.website ?? "");
  const about = (input.description ?? "").trim();
  const summary = (input.summary || input.segment?.summary || "").trim();
  const fromSite = Boolean(domain && book.goal === "customers" && !about && !summary);

  // Look up the hostname only. Never download a user-supplied URL or create a
  // sending project during preview. A supplied brief still works on its own.
  const co = domain && !input.segment ? (await explee.companiesByDomains([domain]).catch(error => {
    if (fromSite && !(error instanceof ProviderError && error.status === 404)) throw error;
    return { companies: [] };
  })).companies?.find(c => !c.domain || productDomain(c.domain) === domain) : undefined;
  const profile = co?.description?.replace(/\s+/g, " ").trim() ?? "";
  if (fromSite && (profile.length < 12 || profile.toLowerCase() === co?.name?.trim().toLowerCase())) {
    throw new NeedsBrief("We couldn’t tell what you sell from this website. Add one sentence about your product and who it helps.");
  }
  const company = input.companyName || co?.name?.trim().slice(0, 80) || (domain ? domain.split(".")[0].replace(/^\w/, (c) => c.toUpperCase()) : "Your company");
  const oneLiner = shortProfile(summary || (book.goal === "customers" ? about : "") || profile || about || co?.industry || "");
  const sector = (co?.industry || (input.playbook.startsWith("re_") ? "real estate" : "")).toLowerCase();

  // 2 · Where to look.
  const marketId = input.market || DEFAULT_MARKET[input.playbook];
  const market = findMarket(marketId);
  const countries = market?.countries ?? [];
  const where = market && countries.length ? market.label : "any country";

  // 3 · The search, read into filters, then real matches.
  const focus = fromSite ? profile.slice(0, 500) : about || oneLiner;
  const voice = book.goal === "customers" && isVoice(focus);
  const starter = book.goal === "customers" ? starters.find(a => a.brief === about) : undefined;
  const audience = voice ? voiceAudience(focus) : undefined;
  const sales = input.playbook === "customers" && input.b2b;
  const searchQuery = sales
    ? `Find ${sales.titles.join(", ") || "business decision makers"} at ${sales.companies || "companies likely to buy this product"} in ${where}. Exclude the supplier and competing vendors. Offer: ${focus}`
    : fromSite
    ? `Find likely business buyers in ${where} for the following product. Identify specific buyer job titles and the types of companies that would use it. Exclude the supplier and similar vendors. Supplier: ${domain}. Product description: ${focus}`
    : starter
    ? `${starter.roles.join(", ")} in ${where}. Buyer request: ${starter.brief}. Find buyers, not sellers of the same service.`
    : audience && about === audience.brief && audience.market === marketId
    ? `${audience.roles.join(", ")} at ${audience.industry} businesses in ${where}. Target request: ${about}. Exclude software providers and voice agencies.`
    : voice
    ? `Find the business customers for this virtual receptionist offer, not voice agencies. Target location: ${where}. Brief: ${about || oneLiner}`
    : searchFor(input.playbook, sector, where, input.stage ?? "", [...new Set([oneLiner, about].filter(Boolean))].join(" "));
  const f = input.segment
    ? { companies_filters: { definition: input.segment.query }, people_filters: { job_titles: input.segment.titles } }
    : await explee.nlToFilters(searchQuery);
  const companyF: CompaniesFilters = { ...(f.companies_filters ?? {}) };
  const peopleF: PeopleFilters = { ...(f.people_filters ?? {}) };
  if (sales && sales.titles.length) peopleF.job_titles = sales.titles;
  if (sales && sales.companies) companyF.definition = sales.companies;
  const buyerType = companyF.definition?.trim();
  if (fromSite && !buyerType && !companyF.industry_nace_section && !peopleF.job_titles?.length) {
    throw new NeedsBrief("We found your website but couldn’t narrow down the audience. Add a sentence about who usually buys your product.");
  }
  if (!peopleF.job_titles?.length) peopleF.job_titles = starter ? [...starter.roles] : audience ? [...audience.roles] : TITLES[input.playbook];
  if (countries.length) { companyF.geo_include = countries; peopleF.geo = countries; }
  else if (marketId === "worldwide") { delete companyF.geo_include; delete peopleF.geo; }
  peopleF.people_per_company_limit ??= input.playbook === "raise" ? 2 : 1;
  const res = await explee.searchPeople({ people_filters: peopleF, company_filters: companyF, page_size: 8 });
  const people = (res.people ?? []).filter(p => !domain || productDomain(p.company_domain || "") !== domain).map(toPerson);
  const total = people.length ? res.meta?.total ?? people.length : 0;

  const titles = (peopleF.job_titles ?? TITLES[input.playbook]).slice(0, 5);
  const audienceSummary = sales || fromSite || input.segment
    ? [titles.join(", "), buyerType, countries.length ? market?.label : "Worldwide"].filter(Boolean).join(" · ")
    : starter || voice ? about || oneLiner : searchQuery;
  const proposal: Proposal = {
    name: `${sales ? "B2B sales" : starter?.name ?? audience?.name ?? (voice ? "Voice demos" : book.label)} · ${company}`.slice(0, 120),
    goal: book.goal,
    audienceSummary,
    targetTitles: titles,
    targetIndustries: audience ? [audience.industry] : input.playbook === "raise" ? ["Venture capital"] : input.playbook === "re_buyers" ? ["Investment management", "Real estate"] : input.playbook === "re_partners" ? ["Real estate"] : [],
    locations: countries.length ? countries.map(countryName) : ["Worldwide"],
    companySize: "any",
    searchQuery,
    offer: [company, starter ? about.split(". ")[0] : voice ? about || oneLiner : oneLiner].filter(Boolean).join(": ").slice(0, 500),
    estimatedContacts: total,
    emailPlan: voice ? voiceSteps : EMAIL_PLAN[input.playbook],
    dailyBudgetUsd: 2,
  };
  if (fromSite && !voice) {
    const description = /[.!?…]$/.test(oneLiner) ? oneLiner : oneLiner + ".";
    proposal.sampleFirstEmail = {
      subject: `${company} for {their_company}`,
      body: `Hi {first},\n\n${description}\n\nWould it help if I sent a short example of how this could work at {their_company}?`,
    };
  }
  return { company, oneLiner, sector, proposal, people, total };
}
