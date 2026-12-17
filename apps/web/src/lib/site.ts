// Marketing content in one place.

export type Solution = {
  slug: string;
  name: string;
  short: string;
  headline: string;
  headlineSerif: string;
  sub: string;
  audience: string[];
  examplePrompt: string;
  email: { recipient: string; subject: string; opening: string; ask: string };
  steps: { title: string; body: string }[];
};

import { audiences } from "./voice";

export const solutions: Solution[] = audiences.map(a => ({
  slug: a.slug, name: a.name, short: a.short,
  headline: "Sell AI receptionists to", headlineSerif: a.slug === "auto-service" ? "auto repair shops."
    : a.slug === "home-services" ? "home service companies." : a.name.toLowerCase() + ".",
  sub: "Reach the people responsible for incoming calls. Show how your receptionist handles " + a.scenario + ".",
  audience: [...a.roles], examplePrompt: a.brief,
  email: { recipient: a.roles[0], subject: a.subject, opening: a.opening, ask: a.ask },
  steps: [
    { title: "Choose a market", body: "Select your territory and the roles you want to reach." },
    { title: "Review your outreach", body: "Check the audience, sample email and sending pace before approving." },
    { title: "Show the call", body: "When someone asks, share your demo and agree on a time to talk." },
  ],
}));

export type Integration = {
  name: string;
  category: "Built in" | "CRM" | "Data" | "Messaging" | "Developers" | "Calendar";
  body: string;
  status: "live" | "soon";
  /** Where to set it up, when live. */
  href?: string;
  /** Connected per account from the Integrations page. */
  connect?: "slack" | "webhook" | "booking";
};

export const integrations: Integration[] = [
  { name: "MCP server", category: "Developers", body: "Use FreshLien from Claude, Cursor or any MCP client.", status: "live", href: "/app/integrations#mcp" },
  { name: "CSV & Sheets", category: "Built in", body: "Export lists, replies and leads to any spreadsheet.", status: "live", href: "/app/leads" },
  { name: "PDF reports", category: "Built in", body: "A clean campaign report, ready to send to a client or board.", status: "live", href: "/app/report" },
  { name: "Slack", category: "Messaging", body: "A message in your channel the moment someone replies or says yes.", status: "live", connect: "slack" },
  { name: "Webhooks", category: "Developers", body: "A JSON POST to your server on every reply and hot lead.", status: "live", connect: "webhook" },
  { name: "Calendly & Cal.com", category: "Calendar", body: "Your booking link goes into every drafted reply.", status: "live", connect: "booking" },
  { name: "HubSpot", category: "CRM", body: "Push interested replies as contacts and deals.", status: "soon" },
  { name: "Salesforce", category: "CRM", body: "Sync leads and activity to your org.", status: "soon" },
  { name: "Pipedrive", category: "CRM", body: "Create deals from warm replies automatically.", status: "soon" },
  { name: "Google Sheets", category: "Data", body: "Live-sync campaigns and leads to a sheet.", status: "soon" },
  { name: "Notion", category: "Data", body: "Log every hot lead to a database.", status: "soon" },
  { name: "Gmail & Outlook", category: "Messaging", body: "Reply to leads from your own inbox.", status: "soon" },
  { name: "Zapier", category: "Developers", body: "Connect FreshLien to 6,000+ apps.", status: "soon" },
];

export const faqs = [
  { q: "Does FreshLien answer phone calls?", a: "Your agency builds the AI receptionist. FreshLien helps you sell it through email outreach, follow-ups and a shared view of interested prospects." },
  { q: "Can I target another industry?", a: "Yes. Describe the businesses, job titles and market you want in a custom campaign. Check your audience and local outreach permissions before approving." },
  {
    q: "What do I get for free?",
    a: "100 emails, free, no card. You read your first two replies in full; after that any plan or email pack opens every reply. Each email after the free ones is $0.08.",
  },
  {
    q: "Does anything send without my approval?",
    a: "Never. The agent researches and plans on its own, but a campaign only starts when you approve it once. After that it runs on autopilot, and it stops on its own when your emails run out.",
  },
  {
    q: "Can I choose how many emails go out?",
    a: "Yes. Every campaign has a volume dial — from a handful to thousands. Each email, including a follow-up, costs $0.08 after your free allowance.",
  },
  {
    q: "Who writes the emails?",
    a: "The agent writes short, specific emails from your brief and changes the angle on each follow-up. You can edit the plan before you approve it.",
  },
  {
    q: "Can I use it from my own tools?",
    a: "Yes. Export to CSV and PDF, connect through our MCP server from Claude or Cursor, and more integrations are on the way.",
  },
  {
    q: "Is it compliant?",
    a: "Every email has a real sender and a one-click opt-out, and unsubscribes are honoured across all your campaigns.",
  },
];

export type ExamplePrompt = { kind: string; text: string };
export const examplePrompts: ExamplePrompt[] = audiences.map(a => ({ kind: a.name, text: a.brief }));
