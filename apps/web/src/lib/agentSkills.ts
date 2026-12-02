import "server-only";

import { recordStatus, type Owner } from "./account";
import { getCampaigns, getLeads, setCampaignState } from "./data";
import { explee, type CompaniesFilters, type ExpleeCompany } from "./explee";
import { allCountries, countryName, findIndustry, findMarket, topMarkets, type Scope } from "./markets";
import { parseSuppress, sendingOverview, suppress } from "./sending";
import type { AgentEvent, AgentResult, Campaign } from "./types";

// What the agent can do besides planning a campaign. Each skill is one job the sending
// provider does, run the agent's way: it reads the request, picks the tool, shows its
// work as it goes and answers with the result. Nothing that sends email happens here.

export type SkillCtx = { live: boolean; owner: Owner; operator: boolean; scope: Scope; emit: (e: AgentEvent) => void };
type Skill = { id: string; match: (t: string) => boolean; run: (text: string, ctx: SkillCtx) => Promise<string> };

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const DOMAIN_RE = /\b((?:[a-z0-9-]+\.)+[a-z]{2,})\b/i;

let seq = 0;
async function step<T>(ctx: SkillCtx, name: string, label: string, fn: () => Promise<T>, summary: (r: T) => string): Promise<T> {
  const id = `s${++seq}`;
  ctx.emit({ type: "tool", id, name, label });
  try {
    const r = await fn();
    ctx.emit({ type: "tool_done", id, ok: true, summary: summary(r) });
    return r;
  } catch (e) {
    ctx.emit({ type: "tool_done", id, ok: false, summary: (e as Error).message.slice(0, 80) });
    throw e;
  }
}
const card = (ctx: SkillCtx, result: AgentResult) => ctx.emit({ type: "result", result });

// ── Find an email ───────────────────────────────────────────
const findEmail: Skill = {
  id: "find_email",
  match: (t) => /\be-?mail( address)?\b/i.test(t) && /\b(find|get|look ?up|what'?s|whats|need|grab)\b/i.test(t) && !/\bcampaign/i.test(t),
  async run(text, ctx) {
    const domain = DOMAIN_RE.exec(text.replace(/\S+@\S+/g, ""))?.[1]?.toLowerCase().replace(/^www\./, "");
    const name = /(?:of|for)\s+([A-Z][\p{L}'’-]+(?:\s+[A-Z][\p{L}'’-]+)+)/u.exec(text)?.[1];
    if (!name || !domain) return "Tell me the person's full name and their company's website, for example: **Find the email of Jane Doe at acme.com**.";
    const [first, ...rest] = name.split(/\s+/);
    const last = rest.join(" ");
    const r = await step(ctx, "find_email", `Finding ${name}'s email`, async () =>
      ctx.live ? explee.findEmail(first, last, domain) : { email: `${first}.${last.split(" ").pop()}@${domain}`.toLowerCase(), email_status: "valid", meta: { credits_charged: 0, remaining_balance: 0 } },
    (x) => (x.email ? x.email_status === "valid" ? "Verified" : "Found, server accepts all mail" : "Not found"));
    if (!r.email) {
      card(ctx, { title: `${name} · ${domain}`, icon: "at-sign", rows: [{ title: "No deliverable address found", sub: "Check the spelling or try the company's main domain.", tone: "bad" }], demo: !ctx.live });
      return `I couldn't find a deliverable address for ${name} at ${domain}.`;
    }
    const sure = r.email_status === "valid";
    card(ctx, {
      title: `${name} · ${domain}`, icon: "at-sign", demo: !ctx.live,
      rows: [{ title: r.email, sub: sure ? "Verified: the mailbox exists" : "The server accepts all mail, so this can't be fully verified", tone: sure ? "good" : "warn" }],
    });
    return sure ? `Found **${r.email}**, verified.` : `Found **${r.email}**. The company's mail server accepts everything, so it can't be fully verified.`;
  },
};

// ── Find a phone number ─────────────────────────────────────
const findPhone: Skill = {
  id: "find_phone",
  match: (t) => /\b(phone|mobile|cell|number)\b/i.test(t) && /linkedin\.com\/in\//i.test(t),
  async run(text, ctx) {
    const url = /(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s/?#]+/i.exec(text)?.[0] ?? "";
    const link = url.startsWith("http") ? url : `https://${url}`;
    const r = await step(ctx, "find_phone", "Finding a direct number", async () => (ctx.live ? explee.findPhone(link) : { phone: "+1 415 555 0134", meta: { credits_charged: 0, remaining_balance: 0 } }),
      (x) => (x.phone ? "Found" : "Not found"));
    card(ctx, { title: "Direct number", icon: "phone", demo: !ctx.live, rows: [r.phone ? { title: r.phone, sub: link.replace(/^https?:\/\//, ""), href: link, tone: "good" } : { title: "No number found for this profile", sub: link.replace(/^https?:\/\//, ""), tone: "bad" }] });
    return r.phone ? `Found a direct number: **${r.phone}**.` : "I couldn't find a direct number for that profile.";
  },
};

// ── Do-not-contact ──────────────────────────────────────────
const doNotContact: Skill = {
  id: "suppress",
  match: (t) => /(don'?t|do not|never|stop)\s+(e-?mail|contact|reach|message|mail|email)|do[- ]not[- ]contact|block ?list|blocklist|suppress|exclude/i.test(t) && (() => { const l = parseSuppress(t); return l.emails.length + l.domains.length > 0; })(),
  async run(text, ctx) {
    const list = parseSuppress(text);
    const r = await step(ctx, "suppress", "Adding to your do-not-contact list", () => suppress(list), (x) => `${x.added} added`);
    card(ctx, {
      title: "Do-not-contact list", icon: "block", demo: r.demo, action: { label: "See the full list", href: "/app/sending#do-not-contact" },
      rows: [...list.domains.map((d) => ({ title: d, sub: "Whole company: nobody at this domain is emailed" })), ...list.emails.map((e) => ({ title: e, sub: "This person is never emailed" }))],
    });
    return `Done. ${[...list.domains, ...list.emails].join(", ")} won't get an email from any of your campaigns.`;
  },
};

// ── Campaign report ─────────────────────────────────────────
const STATUS_WORD: Record<string, string> = { draft: "Draft", launching: "Finding leads", review: "Needs your approval", active: "Sending", paused: "Paused", stopped: "Stopped", failed: "Failed" };
const report: Skill = {
  id: "campaign_report",
  match: (t) => /\bcampaigns?\b|\boutreach\b/i.test(t) && /\b(how|status|stats|results|performance|report|doing|going|overview|show|list|summary)\b/i.test(t) && !/\b(pause|stop|resume|restart|unpause)\b/i.test(t),
  async run(_text, ctx) {
    const { data, demo } = await step(ctx, "list_campaigns", "Checking your campaigns", () => getCampaigns(ctx.owner), (x) => `${x.data.length} campaign${x.data.length === 1 ? "" : "s"}`);
    if (!data.length) return "You don't have any campaigns yet. Tell me who you need to reach and I'll plan the first one.";
    const sum = (f: (c: Campaign) => number) => data.reduce((n, c) => n + f(c), 0);
    const contacted = sum((c) => c.contacted), replies = sum((c) => c.replies), hot = sum((c) => c.interested);
    card(ctx, {
      title: "Your campaigns", icon: "campaign", demo, action: { label: "Open campaigns", href: "/app/campaigns" },
      stats: [
        { label: "Contacted", value: contacted.toLocaleString() },
        { label: "Replies", value: replies.toLocaleString() },
        { label: "Reply rate", value: contacted ? `${((replies / contacted) * 100).toFixed(1)}%` : "—" },
        { label: "Interested", value: hot.toLocaleString() },
      ],
      rows: data.slice(0, 8).map((c) => ({
        title: c.name, sub: STATUS_WORD[c.status] ?? c.status, href: `/app/campaigns/${c.id}`,
        meta: `${c.replies} repl${c.replies === 1 ? "y" : "ies"} · ${c.interested} hot`, tone: c.status === "review" ? "warn" : c.status === "failed" ? "bad" : c.status === "active" ? "good" : undefined,
      })),
    });
    const waiting = data.filter((c) => c.status === "review");
    const best = [...data].sort((a, b) => b.interested - a.interested)[0];
    return [
      `${data.length} campaign${data.length === 1 ? "" : "s"}: **${replies}** replies from ${contacted.toLocaleString()} people, **${hot}** interested.`,
      best && best.interested > 0 ? `Strongest so far: **${best.name}** with ${best.interested} interested.` : "",
      waiting.length ? `${waiting.length === 1 ? `**${waiting[0].name}** has` : `${waiting.length} campaigns have`} leads waiting for your approval before sending.` : "",
    ].filter(Boolean).join("\n\n");
  },
};

// ── Pause / resume ──────────────────────────────────────────
const words = (s: string) => new Set(s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["the", "campaign", "and", "for", "my", "pause", "resume", "stop", "restart"].includes(w)));
const pauseResume: Skill = {
  id: "pause_resume",
  match: (t) => /\b(pause|stop|halt|resume|restart|unpause)\b/i.test(t) && /\bcampaigns?\b/i.test(t),
  async run(text, ctx) {
    const action = /\b(resume|restart|unpause)\b/i.test(text) ? "resume" : "pause";
    const { data } = await step(ctx, "list_campaigns", "Finding the campaign", () => getCampaigns(ctx.owner), (x) => `${x.data.length} found`);
    const candidates = data.filter((c) => (action === "pause" ? c.status === "active" || c.status === "launching" || c.status === "review" : c.status === "paused" || c.status === "stopped"));
    if (!candidates.length) return action === "pause" ? "Nothing is sending right now, so there's nothing to pause." : "None of your campaigns are paused.";
    const want = words(text);
    const scored = candidates.map((c) => ({ c, score: [...words(c.name)].filter((w) => want.has(w)).length })).sort((a, b) => b.score - a.score);
    const pick = candidates.length === 1 ? candidates[0] : scored[0].score > 0 && scored[0].score > (scored[1]?.score ?? 0) ? scored[0].c : null;
    if (!pick) {
      card(ctx, { title: `Which one should I ${action}?`, icon: "campaign", demo: false, rows: candidates.slice(0, 8).map((c) => ({ title: c.name, sub: STATUS_WORD[c.status], href: `/app/campaigns/${c.id}` })) });
      return `You have ${candidates.length} campaigns I could ${action}. Tell me which, by name.`;
    }
    const r = await step(ctx, action === "pause" ? "pause_campaign" : "resume_campaign", `${action === "pause" ? "Pausing" : "Resuming"} ${pick.name}`, () => setCampaignState(pick.id, action), () => (action === "pause" ? "Paused" : "Sending again"));
    await recordStatus(pick.id, action === "pause" ? "paused" : "active").catch(() => {});
    card(ctx, { title: pick.name, icon: "campaign", demo: r.demo, rows: [{ title: action === "pause" ? "Paused" : "Sending", sub: action === "pause" ? "No new emails go out. Replies still reach your inbox." : "New emails go out within your daily budget.", tone: action === "pause" ? "warn" : "good", href: `/app/campaigns/${pick.id}` }] });
    return action === "pause" ? `Paused **${pick.name}**. Replies still come in; say "resume" when you're ready.` : `**${pick.name}** is sending again.`;
  },
};

// ── Replies and hot leads ───────────────────────────────────
const replies: Skill = {
  id: "hot_leads",
  match: (t) => /\b(who|anyone|any|new)\b.{0,20}\b(replied|responded|answered|replies|interested)\b|\bhot leads?\b|\binterested (leads|people)\b|\bwarm leads\b|\bmy leads\b/i.test(t),
  async run(_text, ctx) {
    const { data, demo } = await step(ctx, "get_hot_leads", "Reading your replies", () => getLeads(ctx.owner), (x) => `${x.data.length} interested`);
    if (!data.length) return "No interested replies yet. Replies usually start within two or three days of the first emails.";
    card(ctx, {
      title: "Interested replies", icon: "leads", demo, action: { label: "Open the inbox", href: "/app/inbox" },
      rows: data.slice(0, 8).map((l) => ({ title: l.name, sub: [l.title, l.company].filter(Boolean).join(" · "), meta: l.campaignName, tone: "good" as const })),
    });
    return `**${data.length}** ${data.length === 1 ? "person is" : "people are"} interested. Answer them first: I draft a reply for each in the inbox.`;
  },
};

// ── Balance and spend ───────────────────────────────────────
const balance: Skill = {
  id: "balance",
  match: (t) => /\b(balance|credits?|spend|spent|spending|top ?up|how much money)\b/i.test(t),
  async run(_text, ctx) {
    if (!ctx.operator) {
      card(ctx, { title: "Plan & billing", icon: "billing", demo: false, action: { label: "Open Plan & billing", href: "/app/billing" }, rows: [{ title: "Sending is included in your plan", sub: "Your plan sets how many people you can email each month." }] });
      return "Sending is included in your plan, so there's no balance to manage. Plan & billing shows what's left this month.";
    }
    const { data: o, demo } = await step(ctx, "get_balance", "Checking balance and spend", () => sendingOverview(), (x) => money(x.data.balanceUsd));
    const days = o.dailyBudgetUsd > 0 ? Math.floor(o.balanceUsd / o.dailyBudgetUsd) : 0;
    card(ctx, {
      title: "Sending balance", icon: "billing", demo, action: { label: "Open Sending", href: "/app/sending" },
      stats: [
        { label: "Balance", value: money(o.balanceUsd) },
        { label: "Spent today", value: money(o.spentTodayUsd) },
        { label: "Last 30 days", value: money(o.totals.spendUsd) },
        { label: "Per email", value: money(o.emailPriceUsd) },
      ],
    });
    const status = o.sendStatus === "no_funds" ? " Sending is paused until you top up." : o.sendStatus === "no_card" ? " Add a card to keep sending." : "";
    return `Balance is **${money(o.balanceUsd)}**${days ? `, about ${days} days at your ${money(o.dailyBudgetUsd)}/day budget` : ""}.${status}`;
  },
};

// ── Find companies ──────────────────────────────────────────
const ROLE_WORDS = /\b(heads?|directors?|ceos?|ctos?|cfos?|coos?|vps?|founders?|partners?|managers?|owners?|people|contacts?|decision|buyers?|investors?|angels?|officers?|leads?)\b/i;
const sampleCompanies = (place: string, sector: string): ExpleeCompany[] => [
  { name: "Northwind Systems", domain: "northwind.example", description: `${sector} platform for mid-market teams`, geo: place, size: "51-200" },
  { name: "Halcyon Labs", domain: "halcyon.example", description: `${sector} tools built for regulated industries`, geo: place, size: "11-50" },
  { name: "Brightline Group", domain: "brightline.example", description: `Services and software in ${sector.toLowerCase()}`, geo: place, size: "201-500" },
  { name: "Meridian Works", domain: "meridian.example", description: `Fast-growing ${sector.toLowerCase()} company`, geo: place, size: "51-200" },
  { name: "Copperleaf", domain: "copperleaf.example", description: `${sector} for small businesses`, geo: place, size: "11-50" },
];
const companies: Skill = {
  id: "find_companies",
  match: (t) => /\b(companies|businesses|firms|startups|brands|agencies|manufacturers|retailers|clinics|hospitals|banks|studios|hotels|restaurants|brokerages)\b/i.test(t) && /^\s*(find|list|show|search|get|which|give|look for)\b/i.test(t) && !ROLE_WORDS.test(t),
  async run(text, ctx) {
    const market = ctx.scope.market ? findMarket(ctx.scope.market) : undefined;
    const industry = ctx.scope.industry ? findIndustry(ctx.scope.industry) : undefined;
    const filters = await step(ctx, "understand_brief", "Reading what you're looking for", async () => {
      const lower = text.toLowerCase();
      const named = [...topMarkets(), ...allCountries()].find((m) => lower.includes(m.label.toLowerCase()));
      const f: CompaniesFilters = ctx.live ? { ...((await explee.nlToFilters(text)).companies_filters ?? {}) } : { definition: text, geo_include: named ? named.countries : null };
      if (market) f.geo_include = market.countries.length ? market.countries : null;
      if (industry) f.industry_nace_section = industry.nace;
      return f;
    }, (f) => [f.definition, (f.geo_include ?? []).slice(0, 2).map(countryName).join(", ")].filter(Boolean).join(" · ").slice(0, 80) || "Filters ready");
    const place = market?.label ?? ((filters.geo_include ?? [])[0] ? countryName(filters.geo_include![0]) : "Worldwide");
    const r = await step(ctx, "search_companies", `Searching ${place}`, async () =>
      ctx.live ? explee.searchCompanies(filters, 10) : { companies: sampleCompanies(place, industry?.label ?? "Software"), meta: { total: 1240, results_count: 5, credits_charged: 0, remaining_balance: 0 } },
    (x) => `${(x.meta?.total ?? x.companies.length).toLocaleString()} match`);
    if (!r.companies?.length) return "No companies matched that. Try a wider market or describe them differently.";
    card(ctx, {
      title: `${(r.meta?.total ?? r.companies.length).toLocaleString()} companies`, icon: "company", demo: !ctx.live,
      rows: r.companies.slice(0, 10).map((c) => ({
        title: c.name || c.domain || "Company", sub: (c.description ?? c.industry ?? "").split(/[.;]/)[0].slice(0, 110),
        meta: [c.geo_city || (c.geo ? countryName(c.geo) : ""), c.size ? `${c.size} staff` : ""].filter(Boolean).join(" · "),
        href: c.domain ? `https://${c.domain}` : undefined,
      })),
    });
    return `Found **${(r.meta?.total ?? r.companies.length).toLocaleString()}** companies. Tell me who to reach at them, for example **"heads of operations at these companies"**, and I'll plan the campaign.`;
  },
};

const SKILLS: Skill[] = [findEmail, findPhone, doNotContact, pauseResume, report, replies, balance, companies];

/** Runs the matching skill and returns its reply, or null when the request is a new campaign. */
export async function runSkill(text: string, ctx: SkillCtx): Promise<string | null> {
  const skill = SKILLS.find((s) => s.match(text));
  if (!skill) return null;
  return skill.run(text, ctx);
}
