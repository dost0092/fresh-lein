import "server-only";

import Anthropic from "@anthropic-ai/sdk";
import { getCampaigns, getReplies, searchPeople } from "./data";
import type { AgentEvent, Proposal } from "./types";

type Msg = Anthropic.Beta.BetaMessageParam;
type Emit = (e: AgentEvent) => void;

import { MODEL, client } from "./claude";
const MAX_STEPS = 12;

const SYSTEM = `You are Autopilot, the outreach agent inside FreshLien. You help anyone reach the people they need — investors for a raise, buyers for a deal, customers for a product, partners or hires — by planning and running email outreach campaigns.

How you work:
1. Understand the goal. If the offer, the audience or the geography is unclear, ask at most two short questions in one message. If the user gave enough, don't ask — proceed.
2. Research when it helps: use web_search to understand the user's company, market or the kind of people they should reach.
3. Use search_people to check that the right people exist and to show the user a sample.
4. Call propose_campaign with a complete, specific plan. The user sees it as a card with an "Approve & launch" button.
5. After proposing, tell the user in one or two sentences what you planned and that it starts only when they approve.

You can also answer questions about running campaigns (list_campaigns) and replies (get_inbox), and draft answers to replies.

Rules:
- You never launch, send, pause or spend anything yourself. Only the user can approve a launch, by clicking the button.
- Never claim a campaign is live unless list_campaigns shows it.
- Only put a statistic in an email if the user gave it or it is on their verified Deal Room. Never invent traction.
- Never name the underlying data or sending provider; say "our sending provider" if needed.
- Emails you plan are short (under 120 words), specific, honest, with one clear ask. No hype, no fake familiarity.
- Default daily budget: 10–20 USD unless the user says otherwise. Maximum 100.
- If a tool says data is demo data, say so plainly when it matters.
- Be concise. Use short paragraphs and simple words.`;

/** The campaign plan shape, shared by the agent and by deck/URL intake. */
export const PROPOSAL_SCHEMA = {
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

const tools: Anthropic.Beta.BetaToolUnion[] = [
  { type: "web_search_20260209", name: "web_search", max_uses: 4 },
  {
    name: "search_people",
    description: "Search the professional contact database in plain English (role, company type, industry, location, stage). Returns a sample of matching people. Use it to validate an audience before proposing.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["query", "limit"],
      properties: {
        query: { type: "string", description: "e.g. 'Seed-stage VC partners in the US who invest in proptech'" },
        limit: { type: "integer", description: "How many people to return, 1-10" },
      },
    },
  },
  {
    name: "propose_campaign",
    description: "Show the user a complete campaign plan to approve. This does NOT launch anything; it renders an approval card.",
    strict: true,
    input_schema: PROPOSAL_SCHEMA,
  },
  {
    name: "list_campaigns",
    description: "List the user's campaigns with status, budget, contacts, replies and interested replies.",
    strict: true,
    input_schema: { type: "object", additionalProperties: false, required: [], properties: {} },
  },
  {
    name: "get_inbox",
    description: "Get recent replies across campaigns, newest first, with sentiment.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      required: ["limit"],
      properties: { limit: { type: "integer", description: "1-20" } },
    },
  },
];

const labels: Record<string, string> = {
  web_search: "Researching",
  search_people: "Finding people",
  propose_campaign: "Preparing your plan",
  list_campaigns: "Checking your campaigns",
  get_inbox: "Reading your inbox",
};

async function runTool(name: string, input: Record<string, unknown>, emit: Emit): Promise<{ content: string; summary: string }> {
  switch (name) {
    case "search_people": {
      const limit = Math.min(Math.max(Number(input.limit) || 5, 1), 10);
      const res = await searchPeople(String(input.query ?? ""), limit);
      emit({ type: "people", people: res.data, demo: res.demo });
      return {
        content: JSON.stringify({ demo: res.demo, count: res.data.length, people: res.data }),
        summary: `${res.data.length} matching people${res.demo ? " (demo data)" : ""}`,
      };
    }
    case "propose_campaign": {
      const proposal = input as unknown as Proposal;
      proposal.dailyBudgetUsd = Math.min(Math.max(Number(proposal.dailyBudgetUsd) || 15, 1), 100);
      emit({ type: "proposal", proposal });
      return { content: "Plan shown to the user as an approval card. It is NOT launched until they click Approve & launch.", summary: "Plan ready for approval" };
    }
    case "list_campaigns": {
      const res = await getCampaigns();
      return { content: JSON.stringify(res), summary: `${res.data.length} campaigns${res.demo ? " (demo data)" : ""}` };
    }
    case "get_inbox": {
      const limit = Math.min(Math.max(Number(input.limit) || 10, 1), 20);
      const res = await getReplies();
      const data = res.data.slice(0, limit).map(({ body, ...r }) => ({ ...r, body: body.slice(0, 600) }));
      return { content: JSON.stringify({ demo: res.demo, replies: data }), summary: `${data.length} replies${res.demo ? " (demo data)" : ""}` };
    }
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}

export async function runAgent(messages: Msg[], profile: string, emit: Emit): Promise<Msg[]> {
  const system: Anthropic.Beta.BetaTextBlockParam[] = [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }];
  if (profile.trim()) system.push({ type: "text", text: `About the user's company (from their settings):\n${profile.slice(0, 2000)}` });

  for (let step = 0; step < MAX_STEPS; step++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system,
      tools,
      messages,
    });

    messages.push({ role: "assistant", content: response.content });

    for (const block of response.content) {
      if (block.type === "text" && block.text.trim()) emit({ type: "text", text: block.text });
      if (block.type === "server_tool_use") emit({ type: "tool", id: block.id, name: block.name, label: labels[block.name] ?? block.name });
      if (block.type === "web_search_tool_result") {
        const ok = Array.isArray(block.content);
        emit({ type: "tool_done", id: block.tool_use_id, ok, summary: ok ? `${(block.content as unknown[]).length} sources read` : "Search unavailable" });
      }
    }

    if (response.stop_reason === "refusal") {
      emit({ type: "error", message: "The agent can't help with that request." });
      break;
    }
    if (response.stop_reason === "pause_turn") continue;
    if (response.stop_reason !== "tool_use") break;

    const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      emit({ type: "tool", id: block.id, name: block.name, label: labels[block.name] ?? block.name });
      try {
        const out = await runTool(block.name, block.input as Record<string, unknown>, emit);
        results.push({ type: "tool_result", tool_use_id: block.id, content: out.content });
        emit({ type: "tool_done", id: block.id, ok: true, summary: out.summary });
      } catch (e) {
        const message = (e as Error).message;
        results.push({ type: "tool_result", tool_use_id: block.id, content: message, is_error: true });
        emit({ type: "tool_done", id: block.id, ok: false, summary: "Didn't work — the agent will adjust" });
      }
    }
    messages.push({ role: "user", content: results });
  }

  return messages;
}
