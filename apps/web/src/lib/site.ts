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

export const solutions: Solution[] = [
  {
    slug: "fundraising",
    name: "Fundraising",
    short: "Reach angels and funds that invest at your stage.",
    headline: "Find investors for",
    headlineSerif: "your next round.",
    sub: "Describe your company and your round. FreshLien finds investors who write cheques like yours, sends a short personal note with your deck, follows up, and brings you the ones who want a call.",
    audience: ["Angel investors", "Pre-seed & seed funds", "Series A funds", "Family offices", "Strategic investors"],
    examplePrompt: "We're raising a $1.5M pre-seed for a proptech data platform. Find US angels and seed funds that back real-estate software.",
    email: {
      recipient: "Seed investor",
      subject: "Rental data for small landlords",
      opening: "I saw you backed Harbor’s property platform. We’re building a rental data tool for independent landlords and raising a $1.5M pre-seed round.",
      ask: "Could I send you our deck?",
    },
    steps: [
      { title: "Share the raise", body: "Stage, amount, sector, traction, deck link." },
      { title: "Approve the list", body: "See every investor and why they fit before anything is sent." },
      { title: "Take the calls", body: "Interested replies come first, with an answer drafted." },
    ],
  },
  {
    slug: "real-estate",
    name: "Real estate",
    short: "Find buyers and lenders active in your market.",
    headline: "Reach buyers in",
    headlineSerif: "your local market.",
    sub: "Give FreshLien a property or a buy-box. It finds active cash buyers, small funds, hard-money lenders and agents in that market, shares the deal terms you approve and tracks interested replies.",
    audience: ["Cash buyers", "Small funds & syndicators", "Hard-money lenders", "Listing agents", "Wholesalers"],
    examplePrompt: "3-bed single-family in Tampa, 30% under ARV, closing in 21 days. Find cash buyers and small funds buying in Florida.",
    email: {
      recipient: "Local property buyer",
      subject: "A three-bedroom home in Seminole Heights",
      opening: "I saw your last two renovations in Tampa. I have a three-bedroom in Seminole Heights priced 30% below its estimated value after repairs. We’re looking to close in 21 days.",
      ask: "Would you like the numbers and a walkthrough video?",
    },
    steps: [
      { title: "Drop in the deal", body: "Address, numbers, timeline — or a whole buy-box." },
      { title: "Approve the buyers", body: "A focused list of active buyers in that exact market." },
      { title: "Close faster", body: "Serious buyers surface first so you call them first." },
    ],
  },
  {
    slug: "sales",
    name: "Sales",
    short: "Start conversations with potential customers.",
    headline: "Start conversations",
    headlineSerif: "with buyers.",
    sub: "Tell FreshLien what you sell and who buys it. It researches your market, picks the right roles and companies, writes like a person and books the conversations.",
    audience: ["Founders selling", "Heads of sales", "B2B SaaS", "Services & consultancies", "Manufacturers"],
    examplePrompt: "We sell compliance software to mid-size US banks. Find heads of risk and compliance at banks with 200–2,000 staff.",
    email: {
      recipient: "Head of compliance",
      subject: "Manual reviews at your bank",
      opening: "I noticed you’re hiring three compliance analysts. Our software flags unusual transactions so the team can spend more time on cases that need a closer look.",
      ask: "How are you handling the review queue today?",
    },
    steps: [
      { title: "Describe the offer", body: "What you sell, who it helps, what makes it different." },
      { title: "Approve the plan", body: "Roles, companies, angle, volume and budget — your call." },
      { title: "Work the warm ones", body: "Review suggested answers and send a reply in one click." },
    ],
  },
  {
    slug: "agencies",
    name: "Agencies",
    short: "Manage outreach separately for each client.",
    headline: "One workspace for",
    headlineSerif: "each client.",
    sub: "Give each client its own workspace, brief, budget and inbox. Launch campaigns in minutes and send a PDF report without touching a spreadsheet.",
    audience: ["Lead-gen agencies", "Fractional sales teams", "Fundraising advisors", "Consultants", "Recruiters"],
    examplePrompt: "New client: a Lisbon design studio. Find marketing directors at European boutique hotel groups.",
    email: {
      recipient: "Hotel marketing director",
      subject: "A booking page for your new Lisbon hotel",
      opening: "I saw your new hotel in Lisbon opens this spring. Our studio helps independent hotels make it easier for guests to book directly on their phones.",
      ask: "Could I send two examples from similar properties?",
    },
    steps: [
      { title: "Add a client", body: "Separate workspace, budget and inbox for each." },
      { title: "Approve campaigns", body: "Or let your clients approve them themselves." },
      { title: "Report in seconds", body: "One-click PDF and sheet exports per client." },
    ],
  },
];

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
    a: "Yes. Every campaign has a volume dial — from a handful to thousands. Your plan includes a monthly allowance and extra volume is $25 per 1,000.",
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

export type ExamplePrompt = { kind: "Investors" | "Buyers" | "Customers" | "Partners" | "Lenders"; text: string };

export const examplePrompts: ExamplePrompt[] = [
  { kind: "Investors", text: "Find 40 seed funds in Berlin that back climate software" },
  { kind: "Buyers", text: "Cash buyers for a duplex in Atlanta, 25% under ARV" },
  { kind: "Customers", text: "Heads of procurement at UK hospital groups" },
  { kind: "Investors", text: "Angels who invested in pet-care startups" },
  { kind: "Partners", text: "Boutique hotel groups in Portugal that hire design studios" },
  { kind: "Investors", text: "Family offices in Dubai investing in real estate debt" },
  { kind: "Customers", text: "CTOs at Series B fintechs in New York" },
  { kind: "Lenders", text: "Hard-money lenders active in Phoenix" },
];
