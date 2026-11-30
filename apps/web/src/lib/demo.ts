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
    body: "Interested if the numbers hold. What's the rehab estimate and is the roof original? Can I walk it Thursday?",
  },
  {
    id: "r3", campaignId: "demo-3", campaignName: "Mid-size banks · risk leaders", personId: "p3",
    name: "Priya Shah", title: "Head of Compliance", company: "Harbor Community Bank", email: "priya@example.com",
    sentiment: "not_now", receivedAt: ago(26),
    snippet: "We're mid-audit until March — reach out again then.",
    body: "Thanks — we're mid-audit until March. Please reach out again then.",
  },
  {
    id: "r4", campaignId: "demo-1", campaignName: "Pre-seed · proptech angels", personId: "p4",
    name: "Jordan Miles", title: "Principal", company: "Miles Family Office", email: "jordan@example.com",
    sentiment: "interested", receivedAt: ago(30),
    snippet: "Happy to take a look. Who else is in the round?",
    body: "Happy to take a look. Who else is in the round so far, and what's the timeline to close?",
  },
];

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
