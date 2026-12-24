import type { Analysis, Email, Person, Segment, SiteFacts } from "./scan";
import { audiences } from "./voice";
import { BUYERS, PLACE, buyerKind, matchSeller } from "./buyers";

type Angle = { subject: string; opening: string; ask: string };
type Fit = [name: string, role: string, signal: string, pain: string, subject: string, opening: string, ask: string];

// Match the seller's offer first. Navigation and customer examples often mention
// industries the vendor does not work in itself.
export function inferAudience(facts: SiteFacts, geography: string): Analysis {
  // The visitor's own line replaces what the homepage suggested, instead of competing with it.
  const site = facts.said ? { ...facts, title: "", headings: [], description: facts.said, text: facts.said, industry: null } : facts;
  const primary = [site.title, site.description, ...site.headings.slice(0, 3)].join(" ");
  const page = primary + " " + site.text;
  const product = site.name;
  const segment = ([name, role, signal, pain, subject, opening, ask]: Fit, pitch = signal): Segment => ({
    name, geography, titles: role.split("|"), search: name + " " + signal,
    criteria: [signal, geography], pitch, pain, angle: { subject, opening, ask },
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
    return plan("Customer outreach", product + " helps " + (/startup/i.test(page) ? "startups" : "sales teams") + " " + offer + ".", groups.slice(0, 4).map(g => segment(g)));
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
  const offer = line || site.description.slice(0, 200) || site.title || site.industry || site.domain;
  // Everything else, from a payroll tool to a bakery, goes through the buyer map.
  const headings = site.headings.join(" ");
  // "Bookkeeping for restaurants" sells bookkeeping; "an app for restaurants" sells to that trade.
  const before = site.said?.split(/\s+(?:for|to)\s+/i)[0] ?? "";
  const own = before && !/\b(?:software|saas|platform|app|tool|system|ai|crm)\b/i.test(before) ? matchSeller(before, "", "") : null;
  const seller = own?.sure ? own : matchSeller([site.title, site.description, site.industry ?? ""].join(" "), headings, site.text.slice(0, 5000));
  const groups = seller.buyers.map(kind => {
    const b = BUYERS[kind];
    return segment([b.name, b.titles.join("|"), b.signal, "Who looks after " + seller.task + "?", seller.task, "Who looks after " + seller.task + " at your " + PLACE[kind] + "?", "Could I send you a short example?"], `Often looking for help with ${seller.task}.`);
  });
  // The website names its own customers: put them first.
  const named = primary.match(/\b(?:for|helps?|serving|trusted by|built for|to)\s+((?:[\w-]+ ){0,3}(?:teams|agencies|clinics|firms|shops|studios|manufacturers|retailers|hotels|restaurants|operators|schools|offices|businesses|companies|lawyers|dentists|salons|gyms|cafes|designers|developers|contractors|landlords|nonprofits|startups))\b/i)?.[1]
    ?.replace(/^(?:(?:all|the|your|our|every|any|kinds of|types of|of|more|modern|busy|ambitious|growing|leading|top|small)\s+)+/i, "");
  const kind = named ? buyerKind(named) : null;
  if (named && kind && !/^(?:businesses|companies)$/i.test(named)) {
    const b = BUYERS[kind];
    const name = named[0].toUpperCase() + named.slice(1);
    const own = segment([name, b.titles.join("|"), facts.said ? "Named in your answer" : "Named on your website", "Who looks after " + seller.task + "?", seller.task, "Who looks after " + seller.task + " at your " + PLACE[kind] + "?", "Could I send you a short example?"]);
    own.search = name;
    groups.splice(0, groups.length, own, ...groups.filter(g => g.name !== b.name).slice(0, 3));
  }
  return plan(seller.category, offer, groups);
}

/** "Calendly.com" is "Calendly" when that is how the site speaks of itself. Booking.com stays Booking.com. */
export function brandName(a: Pick<Analysis, "product" | "oneLiner">) {
  const bare = a.product.replace(/\.[a-z]{2,6}$/i, "");
  return bare !== a.product && a.oneLiner.toLowerCase().includes(bare.toLowerCase()) && !a.oneLiner.toLowerCase().includes(a.product.toLowerCase()) ? bare : a.product;
}

export function draftFor(a: Analysis, seg: Segment, person?: Person | null, company?: { name: string } | null): Email {
  const angle: Angle = seg.angle ?? {
    subject: a.product + " for " + seg.name.toLowerCase(),
    opening: seg.pain.endsWith("?") ? seg.pain : "Is this something you run into? " + seg.pain,
    ask: "Could I send a short example for " + (person?.company || company?.name || "your team") + "?",
  };
  const intro = a.oneLiner.replace(/[.!?]+$/, "") + ".";
  return {
    to: person ? [person.first, person.initial && person.initial + "."].filter(Boolean).join(" ") : [seg.titles[0], company?.name].filter(Boolean).join(" · "),
    subject: `${brandName(a)} x ${person?.company || company?.name || "their company"}`,
    body: ["Hi " + (person?.first || "there") + ",", [angle.opening, intro].join(" "), angle.ask, "{Your name}"].join("\n\n"),
    why: [seg.name, seg.pain],
  };
}
