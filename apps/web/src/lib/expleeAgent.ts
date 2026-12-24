import { isVoice, voiceAudience, voiceSteps } from "./voice";
import "server-only";

import { explee, type CompaniesFilters, type PeopleFilters } from "./explee";
import { toPerson } from "./data";
import { countryName, findIndustry, findMarket, type Scope } from "./markets";
import type { AgentEvent, Goal, Proposal } from "./types";

// The FreshLien agent, run entirely on the sending provider: it reads the brief into
// search filters, searches people across every market it covers, and turns the result
// into a plan. The provider writes each email per person once the plan is approved.

type Msg = { role: string; content: unknown };

function goalOf(text: string): Goal {
  const q = text.toLowerCase();
  if (isVoice(text)) return "customers";
  if (/invest|angel|\bvc\b|venture|fund(s|ing)?\b|seed|raise|raising|round/.test(q)) return "investors";
  if (/buyer|cash buyer|acquir|property|real estate|flip|\barv\b|selling (a|my|our)/.test(q)) return "buyers";
  if (/partner|agency|resell|distribut|collab/.test(q)) return "partners";
  if (/hire|hiring|recruit|candidate|engineer(s)? to join/.test(q)) return "hiring";
  return "customers";
}

const DEFAULT_TITLES: Record<Goal, string[]> = {
  investors: ["Partner", "Managing Partner", "Principal", "Angel Investor"],
  buyers: ["Owner", "Acquisitions Manager", "Principal", "Real Estate Investor"],
  customers: ["CEO", "Founder", "Head of Operations"],
  partners: ["Head of Partnerships", "Business Development Director", "Marketing Director"],
  hiring: ["Software Engineer", "Engineering Manager"],
};

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());
const sizeLabel = (s: CompaniesFilters["size"]) =>
  !s ? "any" : s.min && s.max ? `${s.min}–${s.max} staff` : s.min ? `${s.min}+ staff` : s.max ? `up to ${s.max} staff` : "any";

export async function runExpleeAgent(messages: Msg[], profile: string, scope: Scope, emit: (e: AgentEvent) => void) {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const brief = typeof last?.content === "string" ? last.content.trim() : "";
  const goal = goalOf(brief);
  const audience = voiceAudience(brief);
  const market = scope.market ? findMarket(scope.market) : undefined;
  const industry = scope.industry ? findIndustry(scope.industry) : undefined;

  emit({ type: "text", text: "On it. I'll read your brief, search the market and bring you a plan to approve." });

  // 1 · Brief → filters
  emit({ type: "tool", id: "t1", name: "understand_brief", label: "Reading your brief" });
  const f = await explee.nlToFilters(brief);
  const company: CompaniesFilters = { ...(f.companies_filters ?? {}) };
  const people: PeopleFilters = { ...(f.people_filters ?? {}) };
  if (!people.job_titles?.length) people.job_titles = audience ? [...audience.roles] : DEFAULT_TITLES[goal];
  if (market) {
    // An explicit market wins over what the brief implied; Worldwide clears it.
    company.geo_include = market.countries.length ? market.countries : null;
    people.geo = market.countries.length ? market.countries : null;
  }
  if (industry) company.industry_nace_section = industry.nace;
  people.people_per_company_limit ??= 2;

  const countries = (people.geo?.length ? people.geo : company.geo_include) ?? [];
  const places = countries.length ? countries.slice(0, 4).map(countryName) : ["Worldwide"];
  const titles = (people.job_titles ?? []).slice(0, 6);
  const sector = industry?.label ?? (company.definition ? titleCase(company.definition) : "");
  emit({ type: "tool_done", id: "t1", ok: true, summary: [titles.slice(0, 2).join(", "), sector, places.slice(0, 2).join(", ")].filter(Boolean).join(" · ") });

  // 2 · Search
  emit({ type: "tool", id: "t2", name: "search_people", label: `Searching ${market?.label ?? places.join(", ")}` });
  const res = await explee.searchPeople({ people_filters: people, company_filters: company, page_size: 10 });
  const found = (res.people ?? []).map(toPerson);
  const total = res.meta?.total ?? found.length;
  emit({ type: "tool_done", id: "t2", ok: true, summary: total ? `${total.toLocaleString()} match · ${Math.min(5, found.length)} shown` : "No matches" });

  if (!found.length) {
    const reply = `I couldn't find people matching that in ${places.join(", ")}. Try a wider market, fewer constraints, or describe who they are in other words.`;
    emit({ type: "text", text: reply });
    return [...messages, { role: "assistant", content: reply }];
  }
  emit({ type: "people", people: found.slice(0, 5), demo: false });

  // 3 · Plan
  emit({ type: "tool", id: "t3", name: "propose_campaign", label: "Preparing your plan" });
  const who = titles.slice(0, 2).join(" & ") || "Decision makers";
  const at = sector ? ` at ${sector.toLowerCase()} companies` : "";
  const proposal: Proposal = {
    name: `${who}${at} · ${places.slice(0, 2).join(", ")}`.slice(0, 120),
    goal,
    audienceSummary: `${titles.join(", ")}${at} in ${places.join(", ")}.`,
    targetTitles: titles,
    targetIndustries: sector ? [sector] : [],
    locations: countries.length ? countries.map(countryName) : ["Worldwide"],
    companySize: sizeLabel(company.size),
    searchQuery: brief.slice(0, 500),
    offer: isVoice(brief) ? brief.slice(0, 500) : (/^What they offer:\s*(.+)$/m.exec(profile)?.[1] ?? brief).slice(0, 500),
    estimatedContacts: total,
    emailPlan: isVoice(brief) ? voiceSteps : [
      { day: 1, angle: "First email, written for each person from their role and company" },
      { day: 5, angle: "Follow-up with one proof point" },
      { day: 9, angle: "Polite close-the-loop" },
    ],
    dailyBudgetUsd: 10,
  };
  emit({ type: "tool_done", id: "t3", ok: true, summary: `${total.toLocaleString()} people in reach` });
  emit({ type: "proposal", proposal });

  const reply = `Found **${total.toLocaleString()}** people who fit. Approve the plan and I'll collect the best matches and write each first email. You'll see the list and the emails before anything sends.`;
  emit({ type: "text", text: reply });
  return [...messages, { role: "assistant", content: reply }];
}
