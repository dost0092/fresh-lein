// Marketing content in one place.
import { goals, type OutreachGoal } from "./outreach";

export type Solution = {
  goal?: OutreachGoal;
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

import { starters, examples } from "./starters";

const voiceSolutions: Solution[] = audiences.map(a => ({
  slug: a.slug, name: a.name, short: a.short,
  headline: "Sell virtual receptionists to", headlineSerif: a.slug === "auto-service" ? "auto repair shops."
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

const general: Solution[] = starters.map(a => ({
  slug: a.slug, name: a.name, short: a.short,
  headline: a.headline, headlineSerif: a.end,
  sub: a.short + " Start with a sentence about your business and review the people and emails before sending.",
  audience: [...a.roles], examplePrompt: a.brief,
  email: { recipient: a.roles[0], subject: a.subject, opening: a.opening, ask: a.ask },
  steps: [
    { title: "Describe your offer", body: "Tell us what you sell and who might need it." },
    { title: "Review your matches", body: "Check the companies, contacts and first email. Adjust the plan before it sends." },
    { title: "Handle replies", body: "Autopilot follows up until someone responds or opts out. You take over the conversation." },
  ],
}));
const campaigns: Solution[] = [
  {
    slug: "b2b-sales", goal: "b2b", name: "B2B sales", short: "Find the people who sign off.",
    headline: "Start a conversation with", headlineSerif: "the right buyer.",
    sub: "Define the companies you sell to and the people who own the problem. Check the matches and email before reaching out.",
    audience: ["Chief financial officers", "VPs of finance", "Finance directors"],
    examplePrompt: goals.b2b.example,
    email: { recipient: "VP of Finance", subject: "Freight invoice checks", opening: "How do you check invoices against route rates each month? Our software flags differences before your team releases a payment.", ask: "Could I send you a sample report?" },
    steps: [
      { title: "Define a company profile", body: "Name an industry, company size and market." },
      { title: "Choose buyer roles", body: "Enter up to four job titles or let FreshLien suggest them." },
      { title: "Review the plan", body: "Check sample contacts and the sequence, then choose a daily limit." },
    ],
  },
  {
    slug: "investors", goal: "raise", name: "Investors", short: "Reach funds that fit your round.",
    headline: "Introduce your startup to", headlineSerif: "investors in your sector.",
    sub: "Tell us what you’re building and the round you’re raising. Review the fund partners and angels you could reach before you send.",
    audience: ["Angel investors", "General partners", "Fund principals"],
    examplePrompt: goals.raise.example,
    email: { recipient: "Seed fund partner", subject: "Seed round for clinic scheduling", opening: "We’re building a reminder tool for independent clinics. I saw your focus on practice management software and thought our seed round might fit.", ask: "May I send you a short deck?" },
    steps: [
      { title: "Set the round", body: "Choose pre-seed, seed or Series A and the market you want to reach." },
      { title: "Review the introduction", body: "Check investor fit and the facts you want in the first email." },
      { title: "Share your materials", body: "When a partner asks, send your deck or a link to your Data Room." },
    ],
  },
  {
    slug: "property", goal: "re_buyers", name: "Real estate", short: "Meet buyers and brokerages.",
    headline: "Introduce your properties to", headlineSerif: "buyers and brokers.",
    sub: "Run separate campaigns for investment buyers and distribution partners. Give each audience the details they need.",
    audience: ["Family office principals", "Real estate investment directors", "Brokerage owners"],
    examplePrompt: goals.re_buyers.example,
    email: { recipient: "Investment director", subject: "Dubai Hills apartments", opening: "We’re releasing new apartments in Dubai Hills. I can put the floor plans, pricing and handover dates together for your acquisitions team.", ask: "Which unit sizes should I include?" },
    steps: [
      { title: "Pick the audience", body: "Select property buyers for direct interest or brokerages for distribution." },
      { title: "Add the project", body: "Describe the location and inventory or attach your brochure." },
      { title: "Continue the conversation", body: "Review replies and arrange a viewing or a call with a broker." },
    ],
  },
];
export const solutions = [...general, ...campaigns, ...voiceSolutions];
export const featuredSolutions = [{ ...general[0], name: "Startup customers" }, ...campaigns];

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
  { name: "Webhooks", category: "Developers", body: "A JSON POST to your server on every reply and every interested person.", status: "live", connect: "webhook" },
  { name: "Calendly & Cal.com", category: "Calendar", body: "Your booking link goes into every drafted reply.", status: "live", connect: "booking" },
  { name: "HubSpot", category: "CRM", body: "Push interested replies as contacts and deals.", status: "soon" },
  { name: "Salesforce", category: "CRM", body: "Sync leads and activity to your org.", status: "soon" },
  { name: "Pipedrive", category: "CRM", body: "Create deals from warm replies automatically.", status: "soon" },
  { name: "Google Sheets", category: "Data", body: "Live-sync campaigns and leads to a sheet.", status: "soon" },
  { name: "Notion", category: "Data", body: "Log every interested person to a database.", status: "soon" },
  { name: "Gmail & Outlook", category: "Messaging", body: "Reply to leads from your own inbox.", status: "soon" },
  { name: "Zapier", category: "Developers", body: "Connect FreshLien to 6,000+ apps.", status: "soon" },
];

export const faqs = [
  { q: "Can I start with just a website?", a: "Yes. We start with your domain and look for a company profile. If your site is too new to match, tell us what you sell in one sentence. Create an account, approve your plan and our team sets the campaign up within 1 day." },
  { q: "Who is FreshLien for?", a: "Startups selling products or services to businesses in any industry. A software team can reach recruiters, a food supplier can find restaurant buyers, and a design studio can meet new clients. Start with your website or a short description." },
  { q: "Can I target another industry?", a: "Yes. Describe the businesses, job titles and market you want in a custom campaign. Check your audience and local outreach permissions before approving." },
  {
    q: "What do I get for free?",
    a: "100 emails, free, no card. You read your first two replies in full; after that any plan or email pack opens every reply. Each email after the free ones is $0.08.",
  },
  {
    q: "Does anything send without my approval?",
    a: "Never. Autopilot researches and plans on its own, but a campaign only starts when you approve it once. After that it runs on autopilot, and it stops on its own when your emails run out.",
  },
  {
    q: "Can I choose how many emails go out?",
    a: "Yes. Every campaign has a volume dial — from a handful to thousands. Each email, including a follow-up, costs $0.08 after your free allowance.",
  },
  {
    q: "Who writes the emails?",
    a: "Autopilot writes short, specific emails from your brief and changes the angle on each follow-up. You can edit the plan before you approve it.",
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
export const examplePrompts: ExamplePrompt[] = examples.map(a => ({ kind: a.name, text: a.brief }));
