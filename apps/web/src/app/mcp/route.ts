import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { getAnalytics, getCampaigns, getLeads, getReplies, searchPeople } from "@/lib/data";

/**
 * FreshLien MCP server (Streamable HTTP) at <origin>/mcp.
 * Clients authenticate with `Authorization: Bearer <FRESHLIEN_MCP_TOKEN>`.
 * Read-only by design: nothing here launches, sends or spends.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (value: string) => ({ type: "text" as const, text: value });
const json = (summary: string, data: unknown) => ({ content: [text(summary), text(JSON.stringify(data))] });

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      "list_campaigns",
      { title: "List campaigns", description: "Your FreshLien campaigns with status, budget, contacts, replies and interested replies.", inputSchema: z.object({}) },
      async () => {
        const r = await getCampaigns();
        return json(`${r.data.length} campaigns${r.demo ? " (demo data)" : ""}.`, r);
      },
    );
    server.registerTool(
      "get_replies",
      { title: "Get replies", description: "Recent replies across campaigns, newest first, with sentiment.", inputSchema: z.object({ limit: z.number().int().min(1).max(50).default(10) }) },
      async ({ limit }) => {
        const r = await getReplies();
        return json(`${Math.min(limit, r.data.length)} replies${r.demo ? " (demo data)" : ""}.`, { ...r, data: r.data.slice(0, limit) });
      },
    );
    server.registerTool(
      "get_hot_leads",
      { title: "Get hot leads", description: "People who replied with interest or a question.", inputSchema: z.object({}) },
      async () => {
        const r = await getLeads();
        return json(`${r.data.length} hot leads${r.demo ? " (demo data)" : ""}.`, r);
      },
    );
    server.registerTool(
      "get_analytics",
      { title: "Get analytics", description: "Totals across campaigns: contacted, delivered, opened, replied, interested, spend.", inputSchema: z.object({}) },
      async () => {
        const r = await getAnalytics();
        return json(`Analytics${r.demo ? " (demo data)" : ""}.`, r);
      },
    );
    server.registerTool(
      "search_people",
      { title: "Search people", description: "Search professional contacts in plain English, e.g. 'seed VCs in Berlin investing in climate'.", inputSchema: z.object({ query: z.string().min(3), limit: z.number().int().min(1).max(10).default(5) }) },
      async ({ query, limit }) => {
        const r = await searchPeople(query, limit);
        return json(`${r.data.length} people${r.demo ? " (demo data)" : ""}.`, r);
      },
    );
  },
  {
    serverInfo: { name: "freshlien", version: "1.0.0" },
    instructions: "FreshLien runs outreach campaigns. These tools read campaigns, replies, hot leads and analytics, and search contacts. Launching and sending only happen in the FreshLien app.",
  },
);

const authed = withMcpAuth(
  handler,
  (_req, token) => {
    const expected = process.env.FRESHLIEN_MCP_TOKEN;
    if (!expected || !token || token !== expected) return undefined;
    return { token, clientId: "freshlien-owner", scopes: ["read"] };
  },
  { required: true },
);

export { authed as GET, authed as POST, authed as DELETE };
