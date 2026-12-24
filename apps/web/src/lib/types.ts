export type Goal = "investors" | "buyers" | "customers" | "partners" | "hiring";

/** `review`: leads are found and wait for your approval before anything sends. */
/** `queued`: sent to the team. `setup`: the team is setting it up. */
export type CampaignStatus = "queued" | "setup" | "draft" | "launching" | "review" | "active" | "paused" | "stopped" | "failed";

export type Campaign = {
  id: string;
  name: string;
  goal?: Goal;
  status: CampaignStatus;
  dailyBudgetUsd?: number;
  peopleFound?: number;
  metricsUnavailable?: boolean;
  contacted: number;
  replies: number;
  interested: number;
  createdAt?: string;
  projectId?: string;
  autopilot?: boolean;
  approvedAt?: string;
  syncedAt?: string;
  dailyPace?: number;
  brief?: string;
  /** Run by the team for this client: nothing here talks to the sending account directly. */
  managed?: boolean;
  /** Our own record id, also when `id` is the sending account's. */
  recordId?: string;
  intake?: import("./setup").Intake;
  proposal?: Proposal;
  /** Why it stopped on its own, e.g. "out_of_emails". */
  stopReason?: string | null;
};

export type Vertical = "fundraising" | "real_estate" | "sales" | "partners" | "hiring";

/** A company or offer the account runs outreach for. Campaigns live inside it. */
export type Project = {
  id: string;
  name: string;
  website: string;
  summary: string;
  offer: string;
  goal: Goal;
  vertical: Vertical;
  senderName: string;
  createdAt: string;
};

/** What the account can do right now. Read from the server, never trusted from the browser. */
export type AccountSummary = {
  signedIn: boolean;
  /** Runs FreshLien itself (lib/access.ts): sees the admin dashboard. */
  operator?: boolean;
  email: string;
  name: string;
  /** Profile photo from Google sign-in, when there is one. */
  avatar?: string;
  plan: "free" | "starter" | "growth" | "scale";
  paid: boolean;
  /** Emails left to send. */
  balance: number;
  /** Emails sent this calendar month. */
  sentThisMonth: number;
  freeRepliesLeft: number;
  renewsAt: string | null;
  projects: Project[];
  /** False until the sending provider and database are connected on the server. */
  ready: { sending: boolean; accounts: boolean; billing: boolean };
};

export type Reply = {
  id: string;
  campaignId: string;
  campaignName: string;
  personId: string;
  name: string;
  title?: string;
  company?: string;
  email?: string;
  sentiment: "interested" | "question" | "not_now" | "unsubscribe" | "other";
  /** Where this person sits in the pipeline, as set in the inbox or the pipeline. */
  leadStatus?: string | null;
  /** True while they're waiting on an answer from you. */
  needsReply?: boolean;
  snippet: string;
  body: string;
  receivedAt: string;
  /** Thread subject, as the first email set it. */
  subject?: string;
  /** The whole conversation, oldest first: what was sent and what came back. */
  messages?: ReplyMessage[];
  /**
   * Free accounts read their first two replies. A locked reply keeps only what was said
   * in broad terms (intent, length, when) and never who said it; the server strips the rest.
   */
  locked?: boolean;
  /** Short description of a locked reply, e.g. "Asked for the deck · 42 words". */
  teaser?: string;
  /** What a locked reply asked, never who sent it: role and firm type, their asks, language. */
  card?: { who: string; facts: string[]; meta: string };
};

export type ReplyMessage = { id: string; direction: "sent" | "received"; subject?: string; body: string; at: string };

export type Lead = {
  campaignId?: string;
  id: string;
  name: string;
  title?: string;
  company?: string;
  email?: string;
  campaignName: string;
  status: "interested" | "meeting" | "replied";
  lastActivity: string;
};

export type Person = {
  name: string;
  title?: string;
  company?: string;
  location?: string;
  linkedin?: string;
  email?: string;
};

export type Proposal = {
  brief?: string;
  name: string;
  goal: Goal;
  audienceSummary: string;
  targetTitles: string[];
  targetIndustries: string[];
  locations: string[];
  companySize?: string;
  searchQuery: string;
  /** What the user offers this audience, in their words. */
  offer?: string;
  /** What is hard for them today, or why they would say yes. */
  problem?: string;
  /** True facts the emails may quote. */
  proof?: string;
  /** They told us they have nothing to quote yet. */
  noProof?: boolean;
  /** Fundraising only: used to find investors, never put in the first email. */
  amount?: string;
  /** What marks a good match, from the scan. */
  signals?: string[];
  /** Names of companies they'd love to win. */
  examples?: string[];
  /** Who to leave out. */
  avoid?: string[];
  estimatedContacts?: number;
  emailPlan: { day: number; angle: string }[];
  /** Only when a sample exists; on the live path each email is written per person after approval. */
  sampleFirstEmail?: { subject: string; body: string };
  dailyBudgetUsd: number;
  /** Link to the user's verified Deal Room, added to every first email when set. */
  dealRoomUrl?: string;
};

export type Analytics = {
  deliveryTracked?: boolean;
  contacted: number;
  delivered: number;
  opened: number;
  replied: number;
  interested: number;
  spendUsd: number;
  daily: { date: string; sent: number; replies: number }[];
};

export type Sourced<T> = { data: T; demo: boolean };

// Events streamed from /api/agent to the browser (NDJSON).
/** A row in an agent result card: a company, a contact, a campaign, a lead. */
export type ResultRow = { title: string; sub?: string; meta?: string; href?: string; tone?: "good" | "warn" | "bad" };
export type AgentResult = {
  title: string;
  icon?: "company" | "at-sign" | "phone" | "campaign" | "leads" | "block" | "billing";
  stats?: { label: string; value: string }[];
  rows?: ResultRow[];
  action?: { label: string; href: string };
  demo: boolean;
};

export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "result"; result: AgentResult }
  | { type: "tool"; id: string; name: string; label: string }
  | { type: "tool_done"; id: string; summary: string; ok: boolean }
  | { type: "proposal"; proposal: Proposal }
  | { type: "people"; people: Person[]; demo: boolean }
  | { type: "done"; messages: unknown[] }
  | { type: "error"; message: string };

// ── Deal canvas ─────────────────────────────────────────────

/** What the user dropped in: a deck or a URL, read by the agent. */
export type Asset = {
  kind: "deck" | "url";
  label: string; // file name or URL
  company: string;
  oneLiner: string;
  goal: Goal;
  /** Claims the asset makes (e.g. "Growing 30% MoM"). The Deal Room can verify some. */
  claims: string[];
  slides: { n: number; title: string }[];
};

/** A public, dated statement by the person — what makes the email specific and checkable. */
export type SourceSignal = {
  found: boolean;
  kind: "post" | "podcast" | "talk" | "article" | "interview" | "filing" | "other";
  quote: string;
  source: string;
  url?: string;
  date?: string;
};

export type Dossier = {
  signal: SourceSignal;
  draft: { subject: string; body: string };
  whyFit: string;
  demo: boolean;
  createdAt: string;
};

export type ReceiptCheck = { label: string; state: "pass" | "fail" | "pending"; detail: string };

export type Receipt = {
  id: string;
  campaignId: string;
  dispatchedAt: string;
  to: string;
  subject: string;
  checks: ReceiptCheck[];
  demo: boolean;
};

/** One human on the canvas. State drives the only colours on screen. */
export type DealState = "found" | "approval" | "dispatched" | "locked" | "bounced" | "replied";

export type Deal = {
  id: string;
  person: Person;
  state: DealState;
  dossier?: Dossier;
  receipt?: Receipt;
};

export type Board = {
  id: string;
  createdAt: string;
  asset: Asset;
  proposal: Proposal;
  /** Total matches the search reported; deals[] is the sample on the canvas. */
  matched: number;
  /** Live radar readouts, each traceable to a search or a found source. */
  radar: { label: string; value: string }[];
  deals: Deal[];
  demo: boolean;
  campaignId?: string;
};

export type IntakeResult = { asset: Asset; proposal: Proposal; people: Person[]; radar: Board["radar"]; demo: boolean };

// ── Deal Room ───────────────────────────────────────────────

export type RoomMetrics = {
  stripe?: {
    currency: string;
    months: { month: string; revenue: number; customers: number }[];
    mrr: number;
    momGrowth: number | null; // average of last 3 months, fraction
    retention: { month: string; rate: number }[]; // logo retention month over month
    payingCustomers: number;
  };
  github?: {
    repo: string;
    stars: number;
    contributors: number;
    weeks: { week: string; commits: number }[];
    lastPush: string;
  };
};

/** Signed payload behind a public Deal Room link. Any edit breaks the signature. */
export type RoomPayload = {
  v: 1;
  company: string;
  oneLiner: string;
  claims: string[];
  issuedAt: string;
  metrics: RoomMetrics;
};
