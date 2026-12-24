import { sizeText, splitRaise } from "./facts";
import type { Proposal } from "./types";
import { followUpInstructions, writingInstructions } from "./writing";

// One approved campaign, as the fields our sending provider works from. Used to launch it and to show the
// team what to type when a campaign is set up by hand, so the two never differ.
// Limits and meanings come from its API: the campaign's NAME is what it searches from, the offer decides who
// fits, and the emails are written from the instructions.

const flat = (s = "") => s.replace(/\s+/g, " ").trim();
/** Cut at a word, never in the middle of one. */
export function fit(text: string, max: number) {
  const t = flat(text);
  return t.length <= max ? t : t.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/[\s,;:.–-]+$/, "").slice(0, max);
}
const end = (s: string) => (!s || /[.!?]$/.test(s) ? s : `${s}.`);
const list = (items: (string | undefined)[], count: number) => [...new Set(items.map((x) => fit(x ?? "", 200)).filter(Boolean))].slice(0, count);
export const splitList = (text = "") => text.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean);

/** Look-alikes that answer the search but should never get the email. */
function lookalikes(p: Proposal, company: string): string[] {
  const us = company || "the sender";
  switch (p.goal) {
    case "investors": return ["Companies that would buy or resell the product but don’t invest", "Investors who only back another country, sector or stage"];
    case "buyers": return ["Companies that only advertise or list property and don’t buy it or advise buyers"];
    case "partners": return [`Direct competitors of ${us}`];
    case "hiring": return [];
    default: return [`Companies that sell the same thing as ${us}`];
  }
}

export type ProviderBrief = {
  campaign: {
    name: string; offer: string | null; customer_problem: string | null; target_role: string | null; target_geography: string;
    target_company_size: string | null; positive_criteria: string[]; negative_criteria: string[]; example_clients: string[];
  };
  writing: { instructions: string; followup_instructions: string; language: string };
  profile: { company_name: string; description: string };
  facts: { type: "pricing" | "capabilities" | "proof"; title: string; content: string }[];
};

export function providerBrief(p: Proposal, o: { company?: string; sender?: string; roomUrl?: string } = {}): ProviderBrief {
  const company = flat(o.company), offer = flat(p.offer), proof = flat(p.proof), amount = flat(p.amount);
  // The amount helps pick investors. The writer never gets it.
  const pitch = p.goal === "investors" ? splitRaise(offer).offer : offer;
  const where = p.locations.join(", ") || "Worldwide";
  const who = flat(p.audienceSummary) || p.targetTitles.join(", ");
  // The place is only added when the whole name still fits; it is also sent on its own.
  const named = where === "Worldwide" || who.toLowerCase().includes(where.toLowerCase()) ? who : `${who} in ${where}`;
  const raising = p.goal === "investors" && amount ? `${company || "The company"} is raising ${amount.replace(/[.]$/, "")}.` : "";
  return {
    campaign: {
      name: fit(named.length <= 80 ? named : who.length <= 80 ? who : who.split(/,| (?:that|who|which|with|and) /)[0], 80) || fit(p.name, 80),
      offer: [end(offer), raising, end(proof)].filter(Boolean).join(" ").slice(0, 2000) || null,
      customer_problem: flat(p.problem).slice(0, 2000) || null,
      target_role: p.targetTitles.join(", ").slice(0, 2000) || null,
      target_geography: where,
      target_company_size: p.companySize ? sizeText(p.companySize.replace(/ employees$/, "")) || null : null,
      positive_criteria: list([...(p.signals ?? []), who, ...p.targetIndustries.map((i) => `Works in ${i}`)], 20),
      negative_criteria: list([...(p.avoid ?? []), ...lookalikes(p, company)], 20),
      example_clients: list(p.examples ?? [], 50),
    },
    writing: {
      instructions: writingInstructions({ goal: p.goal, senderName: o.sender, company, offer: pitch, problem: p.problem, proof, email: p.sampleFirstEmail }),
      followup_instructions: followUpInstructions({ company, senderName: o.sender, roomUrl: o.roomUrl, steps: p.emailPlan }),
      language: /united kingdom|\buk\b|ireland/i.test(where) ? "en-GB" : "en-US",
    },
    profile: { company_name: company.slice(0, 200), description: [end(pitch), end(proof)].filter(Boolean).join(" ").slice(0, 5000) },
    facts: [
      ...(pitch ? [{ type: "capabilities" as const, title: "What we offer", content: pitch }] : []),
      ...(proof ? [{ type: p.goal === "buyers" ? "pricing" as const : "proof" as const, title: p.goal === "buyers" ? "Price and terms" : "Facts we can quote", content: proof }] : []),
    ],
  };
}
