import type { OutreachGoal } from "./outreach";

// The facts a campaign can't do without. The browser asks for them before the email is written and the
// server refuses a campaign without them, so both read the same list.

export type FactKey = "company" | "audience" | "titles" | "size" | "offer" | "amount" | "problem" | "proof" | "sender";
export type Facts = {
  company: string; audience: string; titles: string[]; size: string; offer: string; amount: string;
  problem: string; proof: string; noProof: boolean; sender: string;
};

type Ask = { label: string; hint: string };
/** The same questions, in the words that fit what they're doing. */
export const QUESTIONS: Record<OutreachGoal, { problem: Ask; proof: Ask & { must?: boolean }; love: Ask; avoid: string; titles: string }> = {
  customers: {
    problem: { label: "What’s hard for them today?", hint: "The front desk calls every patient who misses a visit." },
    proof: { label: "What can you prove?", hint: "40 clinics use it. Missed visits fell 31% in three months." },
    love: { label: "Companies you’d love to win", hint: "Aspen Dental, Heartland Dental" }, avoid: "Hospitals, clinics we already work with", titles: "Practice owner, Office manager",
  },
  b2b: {
    problem: { label: "What’s hard for them today?", hint: "Finance checks every freight invoice by hand." },
    proof: { label: "What can you prove?", hint: "12 logistics firms use it. It finds errors in 1 of 20 invoices." },
    love: { label: "Companies you’d love to win", hint: "DHL, Kuehne+Nagel" }, avoid: "Freight brokers, companies under 20 people", titles: "CFO, VP of Finance",
  },
  raise: {
    problem: { label: "What problem do you solve?", hint: "Clinics lose a day a week to missed visits." },
    proof: { label: "Your traction, in numbers", hint: "40 paying clinics. $40k a month, up 15% monthly.", must: true },
    love: { label: "Investors you’d love to have", hint: "Seedcamp, Point Nine" }, avoid: "Growth funds, crypto funds", titles: "Partner, Angel investor",
  },
  partners: {
    problem: { label: "Why would they say yes?", hint: "Their clients ask them about bookkeeping every month." },
    proof: { label: "What can you prove?", hint: "We look after 60 dental practices. Partners earn 10%." },
    love: { label: "Partners you’d love to have", hint: "ProSites, Dental Intelligence" }, avoid: "Other bookkeepers", titles: "Founder, Head of partnerships",
  },
  re_buyers: {
    problem: { label: "Why would they buy this?", hint: "They want a leased building near the port." },
    proof: { label: "Price, size and terms", hint: "From AED 1.4M, 1 to 3 bedrooms, 60/40 plan, handover 2028.", must: true },
    love: { label: "Buyers you’d love to have", hint: "Emirates REIT, Aldar" }, avoid: "Estate agents, property portals", titles: "Head of acquisitions, Family office principal",
  },
  re_partners: {
    problem: { label: "Why would their clients want it?", hint: "Their buyers ask for ready homes near the marina." },
    proof: { label: "Commission and prices", hint: "7% commission. Homes from AED 2.1M.", must: true },
    love: { label: "Brokerages you’d love to have", hint: "Knight Frank, Savills" }, avoid: "Brokers who only do rentals", titles: "Owner, Head of international sales",
  },
};

export const SIZES = ["1-10", "11-50", "51-200", "201-1,000", "1,000+"];
export const ANY_SIZE = "any";
/** "11-50, 51-200" → "11-50, 51-200 employees" */
export const sizeText = (size: string) => (!size || size === ANY_SIZE ? "" : `${size} employees`);

const PLACEHOLDER = /\[[^\]\n]+\]/;

/** What is still missing, in the order it is asked, each with the sentence to show. */
export function missingFacts(goal: OutreachGoal, f: Facts): Partial<Record<FactKey, string>> {
  const q = QUESTIONS[goal] ?? QUESTIONS.customers;
  return {
    ...(f.company.trim() ? {} : { company: "Add your company name." }),
    ...(f.sender.trim() ? {} : { sender: "Add the name the emails are signed with." }),
    ...(f.offer.trim().length >= 12 ? {} : { offer: "Say what you offer, in a sentence." }),
    ...(goal !== "raise" || /\d/.test(f.amount) ? {} : { amount: "Say how much you’re raising. We use it to find investors, not in the email." }),
    ...(f.audience.trim().length >= 3 ? {} : { audience: "Say who you want to reach, for example “independent dental clinics”." }),
    ...(f.titles.some((t) => t.trim()) ? {} : { titles: "Add at least one job title." }),
    ...(f.size ? {} : { size: "Pick a size, or “Any size”." }),
    ...(f.problem.trim().length >= 12 ? {} : { problem: "One sentence is enough. It decides who we pick and how the email opens." }),
    ...(f.proof.trim().length >= 6 || (f.noProof && !q.proof.must) ? {} : { proof: q.proof.must ? "Add the numbers. People ask for them first." : "Add one true fact, or tick the box below." }),
  };
}

export const missingMail = (subject: string, body: string) => ({
  ...(subject.trim() ? {} : { subject: "Add a subject." }),
  ...(body.trim().length < 20 ? { body: "Write the first email." } : PLACEHOLDER.test(body) ? { body: "Fill in the part in [brackets], or delete it." } : {}),
});

/** "We help clinics. Raising a $1.5M seed." -> what they do, and the amount: that finds investors but stays out of emails. */
export function splitRaise(text: string): { offer: string; amount: string } {
  const all = text.split(/(?<=[.!?])\s+/);
  const round = (x: string) => /\b(?:rais(?:e|es|ing)|round|pre-?seed|seed|series [a-c])\b/i.test(x) && /(?:[$€£]|\b(?:usd|eur|gbp|aed)\s?)\s?\d/i.test(x);
  const said = all.find(round) ?? "";
  return {
    offer: all.filter((x) => !round(x)).join(" ").trim() || text.trim(),
    amount: /(?:[$€£]|\b(?:usd|eur|gbp|aed)\s?)\s?\d[\d.,]*(?:\s?(?:k|m|mn|million|thousand)\b)?/i.exec(said)?.[0].replace(/[.,]$/, "") ?? "",
  };
}
