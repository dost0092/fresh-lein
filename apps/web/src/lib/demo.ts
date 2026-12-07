// Sample data shown when the sending provider is not connected.
// The app always labels it as demo data.
import type { Analytics, Campaign, Lead, Person, Reply } from "./types";

const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export const demoCampaigns: Campaign[] = [
  { id: "demo-1", name: "Pre-seed · proptech angels", goal: "investors", status: "active", dailyBudgetUsd: 15, contacted: 412, replies: 37, interested: 11, createdAt: ago(240) },
  { id: "demo-2", name: "Tampa SFR · cash buyers", goal: "buyers", status: "active", dailyBudgetUsd: 12, contacted: 186, replies: 22, interested: 8, createdAt: ago(120) },
  { id: "demo-3", name: "Mid-size banks · risk leaders", goal: "customers", status: "paused", dailyBudgetUsd: 20, contacted: 640, replies: 41, interested: 9, createdAt: ago(600) },
];

export const demoReplies: Reply[] = [
  {
    id: "r1", campaignId: "demo-1", campaignName: "Pre-seed · proptech angels", personId: "p1",
    name: "Alex Rivera", title: "Partner", company: "Northgate Seed", email: "alex@example.com",
    sentiment: "interested", receivedAt: ago(2),
    snippet: "This is squarely in our thesis. Could you send the deck and a few times next week?",
    body: "Hi — thanks for reaching out. This is squarely in our thesis. Could you send the deck and a few times next week for a 30-minute call?\n\nAlex",
  },
  {
    id: "r2", campaignId: "demo-2", campaignName: "Tampa SFR · cash buyers", personId: "p2",
    name: "Dana Brooks", title: "Owner", company: "Bayline Homes", email: "dana@example.com",
    sentiment: "question", receivedAt: ago(5),
    snippet: "What's the rehab estimate and is the roof original?",
    body: "Hi,\n\nInterested if the numbers hold. What's the rehab estimate, and is the roof original? Could I walk it Thursday morning?\n\nThanks,\nDana",
  },
  {
    id: "r3", campaignId: "demo-3", campaignName: "Mid-size banks · risk leaders", personId: "p3",
    name: "Priya Shah", title: "Head of Compliance", company: "Harbor Community Bank", email: "priya@example.com",
    sentiment: "not_now", receivedAt: ago(26),
    snippet: "We're mid-audit until March — reach out again then.",
    body: "Hi,\n\nThanks for this. We're mid-audit until March, so the timing isn't right. Please reach out again then.\n\nBest regards,\nPriya Shah\nHead of Compliance, Harbor Community Bank",
  },
  {
    id: "r4", campaignId: "demo-1", campaignName: "Pre-seed · proptech angels", personId: "p4",
    name: "Jordan Miles", title: "Principal", company: "Miles Family Office", email: "jordan@example.com",
    sentiment: "interested", receivedAt: ago(30),
    snippet: "Happy to take a look. Who else is in the round?",
    body: "Hi,\n\nHappy to take a look. Who else is in the round so far, and what's the timeline to close?\n\nJordan",
  },
];

// Sample threads, oldest first. "{sender}" is the signed-in user's name, filled in on screen.
const THREADS: Record<string, { subject: string; sent: { body: string; h: number }[] }> = {
  r1: {
    subject: "Ledgerly: books that close themselves",
    sent: [
      { h: 74, body: "Hi Alex,\n\nNorthgate's note on vertical software for property managers is why I'm writing. Ledgerly closes the monthly books for small landlords in minutes instead of days; we're at $42k MRR, up 3.2x in twelve months.\n\nWe're raising a $1.5M pre-seed. Worth a 30-minute call?\n\nBest,\n{sender}" },
      { h: 26, body: "Hi Alex,\n\nA quick follow-up in case this got buried. Happy to send the deck and our verified numbers ahead of a call.\n\nBest,\n{sender}" },
    ],
  },
  r2: {
    subject: "3-bed in Tampa, 30% under ARV",
    sent: [{ h: 30, body: "Hi Dana,\n\nYou bought two homes in Seminole Heights this year, so this may fit: a 3-bed single-family off Florida Ave, listed 30% under ARV, closing in 21 days.\n\nPhotos and comps are ready if you'd like them.\n\nBest,\n{sender}" }],
  },
  r3: {
    subject: "Audit prep for community banks",
    sent: [{ h: 98, body: "Hi Priya,\n\nHarbor's new BSA program caught my eye. We help compliance teams at banks your size cut audit prep from weeks to days.\n\nWould a short walkthrough be useful this quarter?\n\nBest,\n{sender}" }],
  },
  r4: {
    subject: "Ledgerly: books that close themselves",
    sent: [{ h: 52, body: "Hi Jordan,\n\nMiles Family Office backed two proptech companies last year, so I thought of you. Ledgerly closes the books for small landlords in minutes; $42k MRR, up 3.2x in twelve months.\n\nWe're raising a $1.5M pre-seed. Open to a look?\n\nBest,\n{sender}" }],
  },
};

for (const r of demoReplies) {
  const t = THREADS[r.id];
  if (!t) continue;
  const hoursAgo = (Date.now() - new Date(r.receivedAt).getTime()) / 3600_000;
  r.subject = t.subject;
  r.messages = [
    ...t.sent.map((m, i) => ({ id: `${r.id}-s${i}`, direction: "sent" as const, subject: i === 0 ? t.subject : `Re: ${t.subject}`, body: m.body, at: ago(Math.max(m.h, hoursAgo + 1)) })),
    { id: `${r.id}-in`, direction: "received" as const, subject: `Re: ${t.subject}`, body: r.body, at: r.receivedAt },
  ];
}

export const demoLeads: Lead[] = demoReplies
  .filter((r) => r.sentiment === "interested" || r.sentiment === "question")
  .map((r) => ({
    id: r.id, name: r.name, title: r.title, company: r.company, email: r.email,
    campaignName: r.campaignName, status: r.sentiment === "interested" ? "interested" : "replied", lastActivity: r.receivedAt,
  }));

export const demoAnalytics: Analytics = {
  contacted: 1238, delivered: 1201, opened: 702, replied: 100, interested: 28, spendUsd: 384,
  daily: Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.now() - (29 - i) * 86400_000);
    const sent = 40 + Math.round(26 * Math.sin(i / 2.3) + i * 2.4 + ((i * 7) % 5));
    return { date: d.toISOString().slice(0, 10), sent, replies: Math.max(2, Math.round(sent * 0.08 + (i % 3))) };
  }),
};

export function demoPeople(query: string): Person[] {
  const q = query.toLowerCase();
  const investor = /invest|angel|fund|vc|seed|raise/.test(q);
  const buyer = /buyer|cash|real estate|sfr|property|flip/.test(q);
  const rows: Person[] = investor
    ? [
        { name: "Alex Rivera", title: "Partner", company: "Northgate Seed", location: "New York, US" },
        { name: "Jordan Miles", title: "Principal", company: "Miles Family Office", location: "Austin, US" },
        { name: "Sam Okafor", title: "Angel investor", company: "Independent", location: "San Francisco, US" },
        { name: "Riley Chen", title: "Investment Associate", company: "Brickline Ventures", location: "Boston, US" },
        { name: "Morgan Hale", title: "Managing Partner", company: "Cornerstone Capital", location: "Chicago, US" },
      ]
    : buyer
      ? [
          { name: "Dana Brooks", title: "Owner", company: "Bayline Homes", location: "Tampa, US" },
          { name: "Chris Vega", title: "Acquisitions Lead", company: "Gulfside Holdings", location: "St. Petersburg, US" },
          { name: "Taylor Reed", title: "Principal", company: "Reed Capital Partners", location: "Orlando, US" },
          { name: "Jamie Ortiz", title: "Investor", company: "Sunbelt Rentals Fund", location: "Miami, US" },
          { name: "Casey Lin", title: "Lending Manager", company: "Coastal Bridge Lending", location: "Tampa, US" },
        ]
      : [
          { name: "Priya Shah", title: "Head of Compliance", company: "Harbor Community Bank", location: "Charlotte, US" },
          { name: "Evan Price", title: "Chief Risk Officer", company: "Lakeside Savings", location: "Columbus, US" },
          { name: "Nora Kim", title: "VP Operations", company: "Summit Federal", location: "Denver, US" },
          { name: "Leo Grant", title: "Director of Risk", company: "Pioneer Trust", location: "Dallas, US" },
          { name: "Maya Patel", title: "Head of Procurement", company: "Ridgeview Bank", location: "Phoenix, US" },
        ];
  return rows;
}
