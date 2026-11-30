export type Goal = "investors" | "buyers" | "customers" | "partners" | "hiring";

export type CampaignStatus = "draft" | "launching" | "active" | "paused" | "stopped" | "failed";

export type Campaign = {
  id: string;
  name: string;
  goal?: Goal;
  status: CampaignStatus;
  dailyBudgetUsd?: number;
  contacted: number;
  replies: number;
  interested: number;
  createdAt?: string;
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
  snippet: string;
  body: string;
  receivedAt: string;
};

export type Lead = {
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
};

export type Proposal = {
  name: string;
  goal: Goal;
  audienceSummary: string;
  targetTitles: string[];
  targetIndustries: string[];
  locations: string[];
  companySize?: string;
  searchQuery: string;
  estimatedContacts?: number;
  emailPlan: { day: number; angle: string }[];
  sampleFirstEmail: { subject: string; body: string };
  dailyBudgetUsd: number;
};

export type Analytics = {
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
export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool"; id: string; name: string; label: string }
  | { type: "tool_done"; id: string; summary: string; ok: boolean }
  | { type: "proposal"; proposal: Proposal }
  | { type: "people"; people: Person[]; demo: boolean }
  | { type: "done"; messages: unknown[] }
  | { type: "error"; message: string };
