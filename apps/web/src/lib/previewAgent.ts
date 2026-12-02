import { demoPeople } from "./demo";
import { findIndustry, findMarket, type Scope } from "./markets";
import type { AgentEvent, Goal, Person, Proposal } from "./types";

// When sending isn't connected yet (no provider key), the workspace still works end
// to end: the same tool steps run on sample data and the plan can be approved in demo
// mode. Every answer says it's a preview, so nobody mistakes sample people for real ones.

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Kind = { goal: Goal; name: string; audience: string; titles: string[]; industries: string[]; locations: string[]; size: string; contacts: number; subject: string; body: string };

function kindFor(text: string): Kind {
  const q = text.toLowerCase();
  if (/invest|angel|fund|vc|seed|raise|round/.test(q)) return {
    goal: "investors", name: "Pre-seed investors", audience: "US angels and seed funds that have backed early real-estate and data software.",
    titles: ["Partner", "Principal", "Angel investor"], industries: ["Venture capital", "Proptech", "Data software"], locations: ["United States"],
    size: "1–50 staff", contacts: 1840,
    subject: "Proptech data, pre-seed",
    body: "Hi {first},\n\nSaw you backed {recent_deal}. We're building the data layer underneath it: live comps and permits for every US parcel, already used by 40 brokerages.\n\nRaising $1.5M pre-seed. Worth 20 minutes?\n\n{sender}",
  };
  if (/buyer|cash|real estate|property|flip|deal|arv|closing/.test(q)) return {
    goal: "buyers", name: "Cash buyers · Florida", audience: "Cash buyers and small funds actively buying single-family homes in Florida.",
    titles: ["Owner", "Acquisitions", "Principal"], industries: ["Real estate investment", "Private lending"], locations: ["Florida, US"],
    size: "1–20 staff", contacts: 960,
    subject: "3-bed in Tampa, 30% under ARV",
    body: "Hi {first},\n\nYou've bought in {area} recently, so this may fit: 3-bed single-family, 30% under ARV, closing in 21 days.\n\nWant the numbers?\n\n{sender}",
  };
  if (/partner|agency|studio|hotel|collab/.test(q)) return {
    goal: "partners", name: "Partner outreach", audience: "Marketing leaders at companies that hire outside partners like you.",
    titles: ["Marketing Director", "Head of Brand"], industries: ["Hospitality", "Consumer brands"], locations: ["Europe"],
    size: "50–1,000 staff", contacts: 720,
    subject: "A quick idea for {company}",
    body: "Hi {first},\n\nWe worked with groups like yours on {recent_project}. I had one idea for {company} worth showing you.\n\nOpen to a short call?\n\n{sender}",
  };
  if (/bank|credit union|compliance|risk/.test(q)) return {
    goal: "customers", name: "Heads of risk · US banks", audience: "Risk and compliance leaders at US banks with 200–2,000 staff.",
    titles: ["Head of Compliance", "Chief Risk Officer", "Director of Risk"], industries: ["Banking", "Credit unions"], locations: ["United States"],
    size: "200–2,000 staff", contacts: 1250,
    subject: "Exam prep at {company}",
    body: "Hi {first},\n\nMost banks your size spend weeks pulling evidence before an exam. We cut that to a day, and {peer_bank} uses it today.\n\nWorth a look?\n\n{sender}",
  };
  // Anything else: a plan shaped by the brief and the chosen scope, not a canned vertical.
  return {
    goal: "customers", name: "Decision makers", audience: "The people who own this problem at companies that match your brief.",
    titles: ["Head of Operations", "Director", "VP"], industries: ["B2B"], locations: ["United States"],
    size: "50–2,000 staff", contacts: 1100,
    subject: "A faster way for {company}",
    body: "Hi {first},\n\nTeams like yours at {company} usually lose hours to this every week. We fix that, and {peer_company} already runs on it.\n\nWorth a short look?\n\n{sender}",
  };
}

export async function runPreviewAgent(messages: { role: string; content: unknown }[], emit: (e: AgentEvent) => void, scope: Scope = {}) {
  const last = [...messages].reverse().find((m) => m.role === "user");
  const text = typeof last?.content === "string" ? last.content : "";
  const k = kindFor(text);
  const market = scope.market ? findMarket(scope.market) : undefined;
  const industry = scope.industry ? findIndustry(scope.industry) : undefined;
  if (market) k.locations = [market.label];
  if (industry) k.industries = [industry.label, ...k.industries.filter((x) => x !== industry.label && x !== "B2B")].slice(0, 3);
  if (market || industry) {
    const where = [industry?.label, market?.label].filter(Boolean).join(" · ");
    k.name = `${k.name.split(" · ")[0]} · ${where}`;
    k.audience = `${k.audience.replace(/\.$/, "")}, focused on ${where}.`;
  }
  const people: Person[] = k.goal === "partners"
    ? [
        { name: "Inês Duarte", title: "Marketing Director", company: "Casa Atlântica Hotels", location: "Lisbon, PT" },
        { name: "Tom Becker", title: "Head of Brand", company: "Alpenhof Collection", location: "Munich, DE" },
        { name: "Claire Moreau", title: "Marketing Director", company: "Maisons Lumière", location: "Paris, FR" },
        { name: "Marco Bellini", title: "Brand Lead", company: "Villa Serena Group", location: "Milan, IT" },
        { name: "Sofia Lindqvist", title: "Head of Marketing", company: "Nord Boutique Stays", location: "Stockholm, SE" },
      ]
    : demoPeople(text);

  emit({ type: "text", text: "On it. I'll research the market, find the right people and bring you a plan to approve." });
  await wait(500);

  emit({ type: "tool", id: "p1", name: "web_search", label: "Researching" });
  await wait(1400);
  emit({ type: "tool_done", id: "p1", ok: true, summary: "12 sources read" });

  emit({ type: "tool", id: "p2", name: "search_people", label: "Finding people" });
  await wait(1300);
  emit({ type: "tool_done", id: "p2", ok: true, summary: `~${k.contacts.toLocaleString()} match · 5 shown` });
  emit({ type: "people", people, demo: true });

  emit({ type: "tool", id: "p3", name: "propose_campaign", label: "Preparing your plan" });
  await wait(1100);
  const proposal: Proposal = {
    name: k.name, goal: k.goal, audienceSummary: k.audience, targetTitles: k.titles, targetIndustries: k.industries,
    locations: k.locations, companySize: k.size, searchQuery: text.slice(0, 200), estimatedContacts: k.contacts,
    emailPlan: [
      { day: 0, angle: "Short intro tied to their recent activity" },
      { day: 3, angle: "One proof point, one question" },
      { day: 7, angle: "Polite close-the-loop" },
    ],
    sampleFirstEmail: { subject: k.subject, body: k.body },
    dailyBudgetUsd: 10,
  };
  emit({ type: "tool_done", id: "p3", ok: true, summary: "3-step sequence" });
  emit({ type: "proposal", proposal });

  const reply = `Here's the plan. Adjust how many people to reach, then approve. Nothing sends until you do.\n\nThis is a **preview**: the people above are sample data while live research is being connected.`;
  emit({ type: "text", text: reply });
  return [...messages, { role: "assistant", content: reply }];
}
