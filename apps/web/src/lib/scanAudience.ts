import type { Analysis, Email, Person, Segment, SiteFacts } from "./scan";
import { audiences } from "./voice";

type Angle = { subject: string; opening: string; ask: string };
type Fit = [name: string, role: string, signal: string, pain: string, subject: string, opening: string, ask: string];

// Match the seller's offer first. Navigation and customer examples often mention
// industries the vendor does not work in itself.
export function inferAudience(site: SiteFacts, geography: string): Analysis {
  const primary = [site.title, site.description, ...site.headings.slice(0, 3)].join(" ");
  const page = primary + " " + site.text;
  const product = site.name;
  const segment = ([name, role, signal, pain, subject, opening, ask]: Fit): Segment => ({
    name, geography, titles: role.split("|"), search: name + " " + signal,
    criteria: [signal, geography], pitch: signal, pain, angle: { subject, opening, ask },
  });
  const plan = (category: string, oneLiner: string, segments: Segment[]): Analysis =>
    ({ category, product, oneLiner, segments, source: "basic", buyerSearches: [] });

  if (/outreach|prospecting|lead generation|find (?:your |potential |new |business |first )*customers/i.test(primary)
      && /emails?|follow.up|contacts?|outbound/i.test(page)) {
    const follows = /follow.up/i.test(page);
    const offer = follows ? "find buyers, write a personal introduction and follow up by email" : "find prospective customers for an email campaign";
    const groups: Fit[] = [
      ["Founder-led B2B software companies", "Founder|Co-Founder|CEO", "Sell software to a specific profession", "Finding the first few teams willing to try a new product takes time away from building it.", "first product demos", "Where did your last product demo come from? A referral, or someone you reached out to?", "Could I send you three companies that might be a fit and a draft for one of them?"],
      ["Specialist service agencies", "Managing Director|Agency Owner", "Publish client work in one industry", "Referrals can slow down between projects.", "after the next case study", "When a project goes well, how do you find similar businesses to pitch?", "Would you like a shortlist based on one of your recent projects?"],
      ["Industry directories", "Founder|Head of Partnerships", "Invite businesses to create listings", "New categories need listings before they can attract visitors.", "your next listings", "How do you recruit the first businesses when you add a category?", "Could I send a sample invitation for one category?"],
      ["Consulting firms", "Managing Partner|Business Development Director", "Offer a workshop or assessment", "Finding who owns a project can take longer than preparing the proposal.", "workshop invitations", "How are you reaching decision makers outside your existing client list?", "Would a sample invitation to a potential workshop buyer help?"],
    ];
    if (/receptionist|patient calls|voice agent/i.test(page)) {
      groups.splice(1, 0, ["Virtual receptionist providers", "Founder|Head of Sales", "Sell call answering to local businesses", "A call demo only helps if it reaches the person managing the front desk.", "practice managers for a call demo", "Have you tried sending a short after-hours call demo directly to dental practice managers?", "Could I share a sample list of practices and a first email?"]);
    }
    return plan("Customer outreach", product + " helps " + (/startup/i.test(page) ? "startups" : "sales teams") + " " + offer + ".", groups.slice(0, 4).map(segment));
  }

  if (/virtual receptionist|ai receptionist|answer(?:s|ing)? (?:your )?(?:phone )?calls|voice agent/i.test(primary)) {
    const relevant = audiences.filter(a => primary.toLowerCase().includes(a.name.split(" ")[0].toLowerCase()));
    return plan("Phone answering", product + " helps businesses handle incoming calls.", (relevant.length ? relevant : audiences).map(a => ({
      name: a.name, titles: [...a.roles], geography, criteria: [a.industry, geography],
      search: a.industry, pitch: a.short, pain: "How the team handles " + a.scenario + ".",
      angle: { subject: a.subject, opening: "How does your team handle " + a.scenario + "?", ask: "Would you like to hear an example call?" },
    })));
  }

  const line = [site.description, ...site.headings, site.title].flatMap(v => v.split(/(?<=[.!?])\s+| [|–—] /))
    .map(t => t.trim()).find(t => t.length > 12 && t.length <= 200 && !/^(?:enter|paste|get started|book a|sign up|start your|try |welcome|contact us)/i.test(t));
  const offer = line || site.industry || site.domain;
  const profiles: [RegExp, string, string, string, string][] = [
    [/recruit|interview notes|candidate screening/i, "Recruiting agencies", "Recruitment Director|Agency Owner", "Run candidate interviews for clients", "interview feedback and shortlists"],
    [/restaurant|menu photography|food delivery/i, "Independent restaurants", "Restaurant Owner|General Manager", "Offer online ordering", "updating menus across ordering channels"],
    [/dental|dentist/i, "Dental practices", "Practice Manager|Practice Owner", "Accept new patients", "new patient enquiries"],
    [/warehouse|logistics|freight/i, "Distribution centers", "Warehouse Manager|Logistics Director", "Coordinate inbound deliveries", "scheduling freight pickups"],
    [/wedding venues?|venue directory/i, "Wedding venues", "Events Manager|Venue Manager", "Take wedding enquiries", "matching events to available dates"],
    [/construction|contractors/i, "General contractors", "Project Manager|Owner", "Manage multiple job sites", "coordination across job sites"],
    [/accounting|bookkeeping|invoice/i, "Accounting firms", "Managing Partner|Finance Director", "Manage client accounts", "month-end reconciliation"],
    [/real estate|property management/i, "Property managers", "Property Manager|Managing Director", "Manage rental portfolios", "tenant requests across properties"],
    [/ecommerce|e-commerce|shopify/i, "Online retailers", "Ecommerce Manager|Founder", "Sell through an online store", "managing online orders"],
  ];
  const named = primary.match(/\b(?:for|helps?|serving)\s+((?:[\w-]+ ){0,3}(?:teams|agencies|clinics|firms|companies|shops|studios|manufacturers|retailers|hotels|operators|schools|lawyers|designers|developers|businesses))\b/i)?.[1];
  const matches = profiles.filter(([re]) => re.test(primary)).slice(0, 3);
  const groups = matches.map(([,name,role,signal,task]) => segment([name,role,signal,"Who handles " + task + "?",task,"How does your team handle " + task + " today?", "Could I send an example for your team?"]));
  if (named && !groups.some(g => g.name.toLowerCase() === named.toLowerCase())) {
    const name = named[0].toUpperCase() + named.slice(1);
    groups.unshift(segment([name,"Owner|Head of Operations","Named on the website", "Check who evaluates " + product + " for the team.", product + " for " + named, "Who evaluates new services for your team?", "Could I send a short example?"]));
    groups[0].search = name;
  }
  return plan(site.industry || named || matches[0]?.[4] || "Offer to review", offer, groups);
}

export function draftFor(a: Analysis, seg: Segment, person?: Person | null): Email {
  const angle: Angle = seg.angle ?? {
    subject: a.product + " for " + seg.name.toLowerCase(),
    opening: seg.pain.endsWith("?") ? seg.pain : "Is this something you run into? " + seg.pain,
    ask: "Could I send a short example for " + (person?.company || "your team") + "?",
  };
  const intro = a.oneLiner.replace(/[.!?]+$/, "") + ".";
  return {
    to: person ? [person.first, person.initial && person.initial + "."].filter(Boolean).join(" ") : seg.titles[0] + " · sample",
    subject: angle.subject,
    body: ["Hi " + (person?.first || "there") + ",", angle.opening, intro, angle.ask, "{Your name}"].join("\n\n"),
    why: [seg.name, seg.pain],
  };
}
