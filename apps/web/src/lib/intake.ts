import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { hasClaude, runStructured, webFetch, webSearch } from "./claude";
import { searchPeople } from "./data";
import { explee, hasExplee } from "./explee";
import { companyDomain } from "./fileText";
import { countryName } from "./markets";
import type { Asset, Goal, IntakeResult, Proposal } from "./types";

// The plan shape the deck reader fills in (optional; used only when a reader model is configured).
const PROPOSAL_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "name", "goal", "audienceSummary", "targetTitles", "targetIndustries", "locations", "companySize",
    "searchQuery", "estimatedContacts", "emailPlan", "sampleFirstEmail", "dailyBudgetUsd",
  ],
  properties: {
    name: { type: "string", description: "Short campaign name, e.g. 'Pre-seed · proptech angels'" },
    goal: { type: "string", enum: ["investors", "buyers", "customers", "partners", "hiring"] },
    audienceSummary: { type: "string", description: "One sentence: who we will contact and why they fit" },
    targetTitles: { type: "array", items: { type: "string" } },
    targetIndustries: { type: "array", items: { type: "string" } },
    locations: { type: "array", items: { type: "string" } },
    companySize: { type: "string", description: "e.g. '11-200 employees' or 'any'" },
    searchQuery: { type: "string", description: "Plain-English search the sending provider will run" },
    estimatedContacts: { type: "integer" },
    emailPlan: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["day", "angle"],
        properties: { day: { type: "integer" }, angle: { type: "string" } },
      },
    },
    sampleFirstEmail: {
      type: "object",
      additionalProperties: false,
      required: ["subject", "body"],
      properties: { subject: { type: "string" }, body: { type: "string" } },
    },
    dailyBudgetUsd: { type: "number" },
  },
} satisfies Anthropic.Beta.BetaTool.InputSchema;

// "Drop & go": read a deck or a URL, configure the search, return a board-ready result.
// No questions asked — everything the old setup wizard asked for comes from the asset.

const SYSTEM = `You set up outreach from a single asset: a pitch deck, product brief or company website.

Read the asset and work out, without asking the user anything:
- the company, what it does in one line, and who it needs to reach (investors for a raise, buyers, customers, partners or hires);
- the concrete claims the asset makes (traction, revenue, growth, customers) — quoted as stated, never improved;
- for a deck: each slide's number and a 2–5 word title;
- a complete campaign plan for the people they should reach.

Rules:
- Never invent numbers. If the asset doesn't state traction, leave it out of the emails.
- Emails are short (under 120 words), specific and honest, with one clear ask.
- searchQuery is a plain-English description of the people to find (role, firm type, focus, geography, stage).
- Default daily budget 15 USD.
- marketSignals: at most 3 short, factual readouts you actually found in a web search during this task (e.g. "4 seed funds announced proptech theses in 2026"). If you didn't search or found nothing, return [].
Then call submit_brief.`;

const SUBMIT: Anthropic.Beta.BetaTool = {
  name: "submit_brief",
  description: "Submit what you read from the asset and the campaign plan.",
  strict: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["company", "oneLiner", "goal", "claims", "slides", "proposal", "marketSignals"],
    properties: {
      company: { type: "string" },
      oneLiner: { type: "string", description: "What the company does, under 14 words" },
      goal: { type: "string", enum: ["investors", "buyers", "customers", "partners", "hiring"] },
      claims: { type: "array", items: { type: "string" }, description: "Claims exactly as stated in the asset" },
      slides: {
        type: "array",
        description: "Deck slides in order. Empty for a website.",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["n", "title"],
          properties: { n: { type: "integer" }, title: { type: "string" } },
        },
      },
      proposal: PROPOSAL_SCHEMA,
      marketSignals: { type: "array", items: { type: "string" } },
    },
  },
};

type Brief = {
  company: string;
  oneLiner: string;
  goal: Goal;
  claims: string[];
  slides: { n: number; title: string }[];
  proposal: Proposal;
  marketSignals: string[];
};

/** A dropped file: its words (read on the server), and the PDF itself for a reader model. */
export type FileInput = { fileName: string; text: string; slides: string[]; pdfBase64?: string };
export type IntakeInput = FileInput | { url: string };

export async function intake(input: IntakeInput): Promise<IntakeResult> {
  if (!hasClaude()) {
    if ("url" in input) return hasExplee() ? websiteIntake(input.url) : demoIntake(input);
    // A deck, document or note: the company's own website inside it tells the provider who
    // they are, and the slide titles become the deck outline.
    const domain = companyDomain(input.text, input.fileName);
    if (domain && hasExplee()) {
      const r = await websiteIntake(domain);
      return { ...r, asset: { ...r.asset, kind: "deck", label: input.fileName, slides: outline(input.slides) } };
    }
    return demoIntake(input);
  }

  const content: Anthropic.Beta.BetaContentBlockParam[] =
    "url" in input
      ? [{ type: "text", text: `Company website: ${input.url}\nRead it (fetch the page) and set up the outreach.` }]
      : input.pdfBase64
        ? [
            { type: "document", source: { type: "base64", media_type: "application/pdf", data: input.pdfBase64 }, title: input.fileName },
            { type: "text", text: "This is the pitch deck. Set up the outreach." },
          ]
        : [{ type: "text", text: `This is the pitch deck or company document "${input.fileName}":\n\n${input.text.slice(0, 60_000)}\n\nSet up the outreach.` }];

  const brief = await runStructured<Brief>({
    system: SYSTEM,
    content,
    submit: SUBMIT,
    serverTools: "url" in input ? [webFetch(3), webSearch(2)] : [webSearch(2)],
    effort: "medium",
  });

  const proposal = { ...brief.proposal, dailyBudgetUsd: Math.min(Math.max(Number(brief.proposal.dailyBudgetUsd) || 15, 1), 100) };
  const people = await searchPeople(proposal.searchQuery, 8);

  const asset: Asset = {
    kind: "url" in input ? "url" : "deck",
    label: "url" in input ? input.url : input.fileName,
    company: brief.company,
    oneLiner: brief.oneLiner,
    goal: brief.goal,
    claims: brief.claims.slice(0, 8),
    slides: brief.slides.slice(0, 40),
  };

  return {
    asset,
    proposal,
    people: people.data,
    radar: radarFor(proposal, people.data.length, brief.marketSignals),
    demo: people.demo,
  };
}

function radarFor(p: Proposal, sample: number, signals: string[]): IntakeResult["radar"] {
  return [
    { label: "Matched", value: (p.estimatedContacts || sample).toLocaleString() },
    { label: "Roles", value: p.targetTitles.slice(0, 3).join(" · ") || "—" },
    { label: "Where", value: p.locations.slice(0, 3).join(" · ") || "Anywhere" },
    ...signals.slice(0, 3).map((s) => ({ label: "Signal", value: s })),
  ];
}

// ── Website, read by the sending provider: the company profile behind the domain ──

async function websiteIntake(url: string): Promise<IntakeResult> {
  const domain = (() => { try { return new URL(/^https?:/i.test(url) ? url : `https://${url}`).hostname.replace(/^www\./, ""); } catch { return url.trim(); } })();
  const { companies } = await explee.companiesByDomains([domain]);
  const co = companies?.[0];
  if (!co) return demoIntake({ url });

  const name = co.name || domain;
  const what = (co.description || co.industry || "software").split(/[.;]/)[0].slice(0, 140);
  const sector = co.industry || "B2B software";
  const where = co.geo ? countryName(co.geo) : "United States";
  const searchQuery = `Partners and angel investors at funds investing in ${sector.toLowerCase()} startups in ${where}`;
  const proposal: Proposal = {
    name: `Investors · ${name}`,
    goal: "investors",
    audienceSummary: `Partners at seed and early-stage funds and active angels backing ${sector.toLowerCase()} in ${where}.`,
    targetTitles: ["Partner", "Principal", "Angel Investor"],
    targetIndustries: ["Venture capital", sector],
    locations: [where],
    companySize: "any",
    searchQuery,
    offer: `${name}: ${what}`,
    emailPlan: [
      { day: 0, angle: "Why they fit, one line on traction, ask for 20 minutes" },
      { day: 3, angle: "Short bump with the Deal Room link" },
      { day: 8, angle: "Close the loop politely" },
    ],
    dailyBudgetUsd: 15,
  };
  const people = await searchPeople(searchQuery, 8);
  return {
    asset: { kind: "url", label: url, company: name, oneLiner: what, goal: "investors", claims: [], slides: [] },
    proposal,
    people: people.data,
    radar: radarFor(proposal, people.data.length, [sector, where].filter(Boolean)),
    demo: people.demo,
  };
}

const outline = (titles: string[]) => titles.slice(0, 40).map((title, i) => ({ n: i + 1, title }));

// ── Demo (nothing connected): clearly labelled sample, nothing inferred ──

async function demoIntake(input: IntakeInput): Promise<IntakeResult> {
  const label = "url" in input ? input.url : input.fileName;
  const company = !("url" in input)
    ? input.fileName.replace(/\.(pdf|pptx|docx|txt|md)$/i, "").replace(/[-_]+/g, " ").replace(/\b(deck|pitch|final|v\d+)\b/gi, "").trim() || "Your company"
    : (() => { try { return new URL(input.url).hostname.replace(/^www\./, "").split(".")[0]; } catch { return "Your company"; } })();
  const name = company.charAt(0).toUpperCase() + company.slice(1);

  const proposal: Proposal = {
    name: `Seed · ${name}`,
    goal: "investors",
    audienceSummary: "Partners at US seed funds and active angels backing B2B software at pre-seed and seed.",
    targetTitles: ["Partner", "Principal", "Angel investor"],
    targetIndustries: ["Venture capital", "B2B software"],
    locations: ["United States"],
    companySize: "any",
    searchQuery: "Seed-stage VC partners and angels in the US investing in B2B software",
    estimatedContacts: 420,
    emailPlan: [
      { day: 0, angle: "Specific reason they fit, one line on traction, ask for 20 minutes" },
      { day: 3, angle: "Short bump with the Deal Room link" },
      { day: 8, angle: "Close the loop politely" },
    ],
    sampleFirstEmail: {
      subject: `${name} — seed round`,
      body: `Hi {first_name},\n\nYou back early B2B software, so I thought ${name} might be worth 20 minutes.\n\nWe're raising our seed. Verified numbers are in the room linked below.\n\nWorth a call next week?`,
    },
    dailyBudgetUsd: 15,
  };
  const people = await searchPeople(proposal.searchQuery, 8);
  return {
    asset: {
      kind: "url" in input ? "url" : "deck",
      label,
      company: name,
      oneLiner: "Sample brief — connect the agent to read your real asset.",
      goal: "investors",
      claims: [],
      slides: !("url" in input)
        ? input.slides.length ? outline(input.slides) : ["Title", "Problem", "Solution", "Product", "Traction", "Pricing", "Market", "Team", "The ask"].map((title, i) => ({ n: i + 1, title }))
        : [],
    },
    proposal,
    people: people.data,
    radar: radarFor(proposal, people.data.length, []),
    demo: true,
  };
}
