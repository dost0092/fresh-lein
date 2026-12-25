import type { Analytics, Campaign, Lead, Person, Proposal, Reply, ReplyMessage } from "./types";

// A fictional workspace for accounts that have no campaigns yet. It lives only in the browser:
// every person and company is invented, every address uses the reserved .example domain, and
// sampleResponse() answers any action on it locally, so none of it can reach the server.

const DAY = 86_400_000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3_600_000).toISOString();

const CAMPAIGNS = {
  clinics: "sample-clinics", freight: "sample-freight", seed: "sample-seed", referrals: "sample-referrals", agencies: "sample-agencies",
} as const;
type Key = keyof typeof CAMPAIGNS;

const NAMES: Record<Key, string> = {
  clinics: "Dental clinics · United States",
  freight: "Finance leads · Logistics",
  seed: "Seed investors · Health tech",
  referrals: "Referral partners · Agencies",
  agencies: "Recruiting agencies · United Kingdom",
};

type Row = {
  c: Key; name: string; title: string; company: string; host: string; subject: string; sent: string; body: string;
  sentiment: Reply["sentiment"]; stage?: string; needs?: boolean; days: number; hours?: number; draft?: string;
};

const ROWS: Row[] = [
  { c: "clinics", name: "Priya Nair", title: "Practice Owner", company: "Maple Row Dental", host: "maplerow", days: 0, hours: 1, sentiment: "interested", needs: true,
    subject: "Northstar x Maple Row Dental", sent: "Hi Priya,\n\nWhen a patient misses a visit at Maple Row, does someone call them back by hand? Northstar texts them and offers the next open slot.\n\nCould I show you how it works?",
    body: "Hi, yes, our front desk does it by hand and it eats up Monday mornings.\n\nCould we do a short call on Thursday? I'd like our office manager to join.",
    draft: "Hi Priya,\n\nThursday works. Would 10:00 or 14:30 suit you and your office manager? I'll show you what a patient sees after a missed visit, then how your desk confirms the new slot.\n\nIt takes about 20 minutes." },
  { c: "freight", name: "Marcus Hale", title: "VP of Finance", company: "Blue Harbor Freight", host: "blueharbor", days: 0, hours: 4, sentiment: "question", needs: true,
    subject: "Northstar x Blue Harbor Freight", sent: "Hi Marcus,\n\nDoes your team still check carrier invoices against rate sheets by hand? We flag the mismatches before you pay.\n\nWould a sample report be useful?",
    body: "Possibly. How do you handle fuel surcharges? They change weekly for us, and that is where most of the errors come from.",
    draft: "Hi Marcus,\n\nYou can load a new surcharge table each week, and every invoice is checked against the table for its ship date. Anything outside it is flagged with the line and the difference.\n\nShall I send a sample report with surcharges included?" },
  { c: "seed", name: "Lena Fischer", title: "Partner", company: "Orchard Lane Ventures", host: "orchardlane", days: 1, sentiment: "interested", stage: "Hot", needs: true,
    subject: "Northstar x Orchard Lane Ventures", sent: "Hi Lena,\n\nYou've written about software for independent clinics. We help them fill missed appointments.\n\nMay I send you a short deck?",
    body: "Please do. I'm most interested in how a clinic finds you and how long setup takes.",
    draft: "Hi Lena,\n\nI'll share the deck in this thread. Slides 4 and 5 cover how clinics find us and what the first week of setup looks like.\n\nIf it's a fit, are you free for a call next week?" },
  { c: "clinics", name: "Tom Becker", title: "Operations Director", company: "Harbor Smile Group", host: "harborsmile", days: 2, sentiment: "interested", stage: "Call booked",
    subject: "Northstar x Harbor Smile Group", sent: "Hi Tom,\n\nWith several clinics, how do you see which ones have open slots this week?\n\nCould I show you a one-page view?",
    body: "That would help. I booked the Tuesday slot. Please have an example with more than one location." },
  { c: "freight", name: "Aisha Bello", title: "Head of Accounts Payable", company: "Summit Lane Logistics", host: "summitlane", days: 3, sentiment: "interested", stage: "Demo",
    subject: "Northstar x Summit Lane Logistics", sent: "Hi Aisha,\n\nHow many carrier invoices does your team check by hand each month?\n\nI can show you which checks are easy to automate.",
    body: "Thanks for the walkthrough. I've shared it with our controller. Can you send the security questionnaire?" },
  { c: "referrals", name: "Elena Cruz", title: "Founder", company: "Elm & Finch Studio", host: "elmfinch", days: 4, sentiment: "interested", stage: "Won",
    subject: "Northstar x Elm & Finch Studio", sent: "Hi Elena,\n\nYour studio builds sites for dental practices. When a client asks about bookings, could you introduce us? We'd do the same for you.",
    body: "Happy to. I have two clients who asked about this last month, so let's start with those." },
  { c: "clinics", name: "Grace Lin", title: "Office Manager", company: "Cedar Street Dental", host: "cedarstreet", days: 5, sentiment: "question",
    subject: "Northstar x Cedar Street Dental", sent: "Hi Grace,\n\nWho follows up when a patient misses a visit at Cedar Street?\n\nWe send the text and offer a new time.",
    body: "Does it work with the booking system we already use, or would we need to switch?" },
  { c: "seed", name: "Omar Said", title: "Angel Investor", company: "Said Holdings", host: "saidholdings", days: 6, sentiment: "interested",
    subject: "Northstar x Said Holdings", sent: "Hi Omar,\n\nYou've backed two healthcare operators. We build software for clinic front desks.\n\nWould you like the one-page summary?",
    body: "Yes, send the summary. I can give you my view by the end of the week." },
  { c: "freight", name: "Daniel Osei", title: "Controller", company: "Red Pine Carriers", host: "redpine", days: 8, sentiment: "not_now",
    subject: "Northstar x Red Pine Carriers", sent: "Hi Daniel,\n\nDo invoice errors reach you before or after payment?\n\nI can show you how to catch them earlier.",
    body: "We're changing accounting systems until spring. Please ask me again in April." },
  { c: "clinics", name: "Sofia Marin", title: "Practice Owner", company: "Willow Park Dental", host: "willowpark", days: 11, sentiment: "not_now",
    subject: "Northstar x Willow Park Dental", sent: "Hi Sofia,\n\nHow does Willow Park fill a slot when someone cancels the same day?",
    body: "We keep a waiting list and it works well for us. Thanks for asking." },
];

const personId = (r: Row) => r.host;
const idOf = (r: Row) => `${CAMPAIGNS[r.c]}-${personId(r)}`;

function replies(): Reply[] {
  return ROWS.map((r) => {
    const at = ago(r.days, r.hours);
    const messages: ReplyMessage[] = [
      { id: `${r.host}-0`, direction: "sent", subject: r.subject, body: r.sent, at: ago(r.days + 1, r.hours) },
      { id: `${r.host}-1`, direction: "received", subject: `Re: ${r.subject}`, body: r.body, at },
    ];
    return {
      id: idOf(r), campaignId: CAMPAIGNS[r.c], campaignName: NAMES[r.c], personId: personId(r), name: r.name, title: r.title, company: r.company,
      email: `${r.name.split(" ")[0].toLowerCase()}@${r.host}.example`, sentiment: r.sentiment, leadStatus: r.stage ?? null, needsReply: !!r.needs,
      snippet: r.body.replace(/\s+/g, " ").slice(0, 140), body: r.body, receivedAt: at, subject: r.subject, messages,
    };
  });
}

// Totals are counted from the conversations above, so every screen agrees.
function campaign(key: Key, extra: Partial<Campaign> & Pick<Campaign, "status" | "contacted">): Campaign {
  const mine = ROWS.filter((r) => r.c === key);
  return { id: CAMPAIGNS[key], name: NAMES[key], brief: proposal(key).brief, proposal: proposal(key), replies: mine.length, interested: mine.filter((r) => r.sentiment === "interested").length, ...extra };
}
const PLANS_BY: Record<Key, { audience: string; titles: string[]; industries: string[]; where: string; offer: string }> = {
  clinics: { audience: "Owners and operations leads at independent dental clinics", titles: ["Practice Owner", "Operations Director", "Office Manager"], industries: ["Dental clinics"], where: "United States", offer: "Texts patients after a missed visit and offers the next open slot." },
  freight: { audience: "Finance leads at freight and logistics companies", titles: ["VP of Finance", "Head of Accounts Payable", "Controller"], industries: ["Freight", "Logistics"], where: "United States", offer: "Checks carrier invoices against rate sheets before they are paid." },
  seed: { audience: "Angels and seed funds that back health software", titles: ["Partner", "Angel Investor"], industries: ["Venture capital"], where: "Europe and United States", offer: "Software that helps independent clinics fill missed appointments." },
  referrals: { audience: "Studios and agencies with dental clients", titles: ["Founder"], industries: ["Design agencies"], where: "United States", offer: "Introduce us to clients who ask about bookings. We do the same for you." },
  agencies: { audience: "Owners of recruiting agencies", titles: ["Owner", "Managing Director", "Head of Delivery"], industries: ["Recruiting"], where: "United Kingdom", offer: "Turns interview notes into one summary for each candidate." },
};
function proposal(key: Key): Proposal {
  const x = PLANS_BY[key];
  const mail = key === "agencies" ? REVIEW.emails[0] : ROWS.find((r) => r.c === key);
  const first = mail && ("sent" in mail ? { subject: mail.subject, body: mail.sent } : { subject: mail.subject, body: mail.body });
  return {
    brief: `Reach ${x.audience.charAt(0).toLowerCase()}${x.audience.slice(1)}.`, name: NAMES[key], goal: key === "seed" ? "investors" : key === "referrals" ? "partners" : "customers",
    audienceSummary: x.audience, targetTitles: x.titles, targetIndustries: x.industries, locations: [x.where], searchQuery: x.audience, offer: x.offer,
    emailPlan: [{ day: 1, angle: "Ask one question about how they do it today." }, { day: 5, angle: "Offer an example they can look at in two minutes." }, { day: 9, angle: "Ask whether someone else looks after this." }],
    sampleFirstEmail: first ?? { subject: "", body: "" }, dailyBudgetUsd: 0,
  };
}

function campaigns(): Campaign[] {
  return [
    campaign("clinics", { goal: "customers", status: "active", autopilot: true, contacted: 148, peopleFound: 412, dailyPace: 30, createdAt: ago(16) }),
    campaign("freight", { goal: "customers", status: "active", autopilot: true, contacted: 96, peopleFound: 238, dailyPace: 20, createdAt: ago(12) }),
    campaign("seed", { goal: "investors", status: "active", autopilot: false, contacted: 54, peopleFound: 120, dailyPace: 10, createdAt: ago(9) }),
    campaign("agencies", { goal: "customers", status: "review", autopilot: false, contacted: 0, peopleFound: 186, dailyPace: 20, createdAt: ago(1) }),
    campaign("referrals", { goal: "partners", status: "paused", autopilot: false, contacted: 22, peopleFound: 64, dailyPace: 10, createdAt: ago(20) }),
  ];
}

function analytics(): Analytics {
  const list = campaigns();
  const contacted = list.reduce((n, c) => n + c.contacted, 0);
  const shape = [0, 0, 0, 0, 0, 6, 9, 11, 12, 10, 3, 2, 12, 15, 17, 16, 14, 4, 3, 16, 19, 21, 20, 18, 5, 4, 18, 22, 23, 20];
  const total = shape.reduce((a, b) => a + b, 0);
  const daily = shape.map((n, i) => ({ date: ago(shape.length - 1 - i).slice(0, 10), sent: n, replies: ROWS.filter((r) => r.days === shape.length - 1 - i).length }));
  // Keep the daily bars and the total equal.
  daily[daily.length - 1].sent += contacted - total;
  return { deliveryTracked: false, contacted, delivered: 0, opened: 0, replied: ROWS.length, interested: ROWS.filter((r) => r.sentiment === "interested").length, spendUsd: Number((contacted * 0.08).toFixed(2)), daily };
}

function leads(): Lead[] {
  return replies().filter((r) => r.sentiment === "interested").map((r) => ({
    id: r.id, campaignId: r.campaignId, name: r.name, title: r.title, company: r.company, email: r.email, campaignName: r.campaignName,
    status: r.leadStatus === "Call booked" ? "meeting" : "interested", lastActivity: r.receivedAt,
  }));
}

const REVIEW: { people: Person[]; emails: { to: string; subject: string; body: string }[] } = {
  people: [
    { name: "Jo Stone", title: "Owner", company: "Pine Search", location: "London" },
    { name: "Callum Reid", title: "Managing Director", company: "Northgate Talent", location: "Manchester" },
    { name: "Hannah Price", title: "Head of Delivery", company: "Fern & Co Recruitment", location: "Bristol" },
    { name: "Yusuf Demir", title: "Founder", company: "Lantern Hiring", location: "Leeds" },
  ],
  emails: [
    { to: "Jo Stone", subject: "Northstar x Pine Search", body: "Hi Jo,\n\nHow do you combine notes when two people interview the same candidate? We turn them into one summary your client can read.\n\nCould I send you an example?" },
    { to: "Callum Reid", subject: "Northstar x Northgate Talent", body: "Hi Callum,\n\nHow long does it take your team to write up a shortlist after the last interview?\n\nI can show you a faster way to do it." },
  ],
};

/** The sample for a list endpoint, or undefined when that endpoint has none. */
export function sampleFor(url: string): unknown {
  switch (url.split("?")[0]) {
    case "/api/campaigns": return campaigns();
    case "/api/inbox": return replies();
    case "/api/leads": return leads();
    case "/api/analytics": return analytics();
  }
}

export const isSampleId = (id: unknown): boolean => typeof id === "string" && id.startsWith("sample-");

/** Answers a request about a sample record. Returns undefined for everything real. */
/** Sample campaigns approved on this page. A reload puts them back. */
const approved = new Set<string>();

export function sampleResponse(url: string, init?: RequestInit): unknown {
  let body: { campaignId?: string; reply?: Reply; mode?: string; subject?: string; body?: string } = {};
  if (typeof init?.body === "string") { try { body = JSON.parse(init.body); } catch { /* not JSON */ } }
  const [path, query = ""] = url.split("?");
  const id = path.match(/^\/api\/campaigns\/([^/]+)/)?.[1] ?? body.campaignId ?? body.reply?.campaignId ?? new URLSearchParams(query).get("campaignId");
  if (!isSampleId(id)) return undefined;
  if (path === "/api/inbox/draft") {
    const row = ROWS.find((r) => idOf(r) === body.reply?.id);
    const first = row?.name.split(" ")[0] ?? "there";
    return { draft: row?.draft ?? `Hi ${first},\n\nThanks for your reply. I'll follow up here with the details you asked for.`, demo: true };
  }
  const c = campaigns().find((x) => x.id === id);
  if (path === `/api/campaigns/${id}` && typeof init?.body === "string" && init.body.includes('"approve"')) approved.add(id!);
  if (path.endsWith("/status")) {
    const line = c && (c.status === "active" || approved.has(c.id)) ? { state: "sending", tone: "ok", text: `Sending up to ${c.dailyPace} emails a day.`, sendingNow: true }
      : c?.status === "review" ? { state: "review", tone: "wait", text: "Waiting for your approval.", sendingNow: false }
      : { state: "paused", tone: "stop", text: "Paused. Nothing is going out.", sendingNow: false };
    return { data: line, demo: true };
  }
  if (path.endsWith("/insights")) {
    if (init?.method === "PATCH") return { data: { mode: body.mode, subject: body.subject, body: body.body, warnings: [] }, demo: true };
    const sent = c?.contacted ?? 0, first = Math.round(sent * 0.6), got = c?.replies ?? 0, early = Math.ceil(got * 0.7), hot = c?.interested ?? 0;
    const step = (n: number, emails_sent: number, r: number, hot_replies: number) => ({ step: n, emails_sent, replies: r, hot_replies, reply_rate_pct: emails_sent ? (100 * r) / emails_sent : 0 });
    const hotEarly = Math.min(early, hot);
    return { data: { steps: sent ? [step(1, first, early, hotEarly), step(2, sent - first, got - early, hot - hotEarly)] : [], copy: { mode: "instructions", subject: null, body: "Ask one question about how they do it today. Offer an example, not a meeting.", warnings: [] } }, demo: true };
  }
  if (path.startsWith("/api/campaigns/") && (init?.method ?? "GET") === "GET") return { data: REVIEW, demo: true };
  return { ok: true, demo: true };
}
