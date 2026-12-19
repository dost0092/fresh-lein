import { starters } from "./starters";
import { isVoice, voiceAudience } from "./voice";
// The three emails of each playbook, as a person would write them. The live agent writes a
// version for every recipient from their profile; these show the shape and tone up front.

export type Playbook = "raise" | "re_buyers" | "re_partners" | "customers" | "partners";
export type Email = { day: number; subject: string; body: string };
type Fill = { stage?: string; company: string; oneLiner: string; sector: string; sender: string; market: string };

const first = (name: string) => name.trim().split(/\s+/)[0] || "Sam";
const lower = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s).replace(/\.$/, "");

export function sequence(p: Playbook, f: Fill): Email[] {
  const me = first(f.sender);
  const co = f.company || "We";
  const what = f.oneLiner ? lower(f.oneLiner) : "[what you do, in one line]";
  const sector = f.sector || "your sector";
  if (p === "customers" && isVoice(f.oneLiner)) {
    const a = voiceAudience(f.oneLiner);
    const subject = a?.subject ?? "incoming calls";
    return [
      { day: 1, subject, body: `Hi {first},\n\n${a?.opening ?? "How does {their_company} handle calls when the team is busy? We build virtual receptionists for businesses like yours."}\n\n${a?.ask ?? "Would you like to hear a sample call?"}\n\n${me}` },
      { day: 4, subject: `Re: ${subject}`, body: `Hi {first},\n\nI could show you how the receptionist handles ${a?.scenario ?? "a caller requesting a booking"}. What would you want your team to handle directly?\n\n${me}` },
      { day: 9, subject: `Re: ${subject}`, body: `Hi {first},\n\nWould a short demo be helpful, or is your current phone setup working well? I’ll leave it here either way.\n\n${me}` },
    ];
  }
  switch (p) {
    case "raise":
      return [
        { day: 1, subject: `${co} — ${sector} ${f.stage || "seed"}`, body: `Hi {first},\n\nYou've backed {portfolio_example}, so I thought this might be worth a minute.\n\n${co} ${what}. [One line of traction, e.g. $40k MRR, up 15% a month.]\n\nWould you like to see the deck?\n\n${me}` },
        { day: 5, subject: `Re: ${co} — ${sector} ${f.stage || "seed"}`, body: `Hi {first},\n\nOne update since my note: [a new number or a customer win].\n\nHappy to send the deck, or a two-minute summary if that's easier.\n\n${me}` },
        { day: 11, subject: `Re: ${co} — ${sector} ${f.stage || "seed"}`, body: `Hi {first},\n\nI'll close the loop here. If ${sector} at this stage isn't a fit right now, no need to reply.\n\nIf it is, the deck is one reply away.\n\n${me}` },
      ];
    case "re_buyers":
      return [
        { day: 1, subject: `${co} — details for you`, body: `Hi {first},\n\nI'm writing because you invest in residential property in ${f.market || "the region"}.\n\n${co}: ${what}. [Price, size and payment plan in one line.]\n\nShall I send the floor plans and recent comparable sales?\n\n${me}` },
        { day: 5, subject: `Re: ${co} — details for you`, body: `Hi {first},\n\nThe number most buyers ask about first: [gross yield or price per sq ft].\n\nI can share the full sheet or arrange a private viewing this week.\n\n${me}` },
        { day: 11, subject: `Re: ${co} — details for you`, body: `Hi {first},\n\nLast note from me. If the timing isn't right, no reply needed.\n\nIf you'd like to see it before it's listed more widely, just say so.\n\n${me}` },
      ];
    case "re_partners":
      return [
        { day: 1, subject: `Inventory for your clients — ${co}`, body: `Hi {first},\n\nYour team sells overseas property to buyers in {their_city}.\n\n${co}: ${what}. We pay [commission]% to partner brokerages, with marketing material ready to send.\n\nWorth a 15-minute call to see if it fits your clients?\n\n${me}` },
        { day: 5, subject: `Re: Inventory for your clients — ${co}`, body: `Hi {first},\n\nOne unit your buyers usually ask for: [unit type, price, payment plan].\n\nI can send the partner pack today.\n\n${me}` },
        { day: 11, subject: `Re: Inventory for your clients — ${co}`, body: `Hi {first},\n\nClosing the loop. If you add new developers later in the year, I'd be glad to be on the list.\n\n${me}` },
      ];
    case "partners":
      return [
        { day: 1, subject: `${co} + {their_company}`, body: `Hi {first},\n\nWe both sell to [shared customer]. ${co} ${what}.\n\nA few of our customers have asked about what you do. Open to a short call about referring them both ways?\n\n${me}` },
        { day: 5, subject: `Re: ${co} + {their_company}`, body: `Hi {first},\n\nAn example of how this works: [a partnership like this one and what it brought].\n\nWorth 15 minutes?\n\n${me}` },
        { day: 11, subject: `Re: ${co} + {their_company}`, body: `Hi {first},\n\nI'll leave it here. If partnerships move up your list, I'm one reply away.\n\n${me}` },
      ];
    default: {
      const example = starters.find(a => f.oneLiner.includes(a.brief.split(". ")[0]));
      const subject = example?.subject ?? "A question for {their_company}";
      const offer = f.oneLiner.replace(f.company + ": ", "").trim().split(/(?<=[.!?])\s/)[0];
      const intro = example ? example.opening + "\n\n" + example.ask
        : /^(?:we|i) (?:build|built|offer|help|run|make|provide|design|create|sell)\b/i.test(offer)
        ? `${offer.replace(/[.]$/, "")}. Would a short example for {their_company} be useful?`
        : "Would you be the right person at {their_company} to review a short overview of what we offer?";
      return [
        { day: 1, subject, body: `Hi {first},\n\n${intro}\n\n${me}` },
        { day: 4, subject: `Re: ${subject}`, body: `Hi {first},\n\nWould it help if I sent a short example tailored to {their_company}? You can review it by email.\n\n${me}` },
        { day: 9, subject: `Re: ${subject}`, body: `Hi {first},\n\nI’ll leave it here for now. If this becomes useful later, just reply and I’ll send the details.\n\n${me}` },
      ];
    }
  }
}

/** Splits a template into plain text and {fields} / [notes] so the UI can highlight them. */
export function tokens(body: string): { t: string; kind: "text" | "field" | "note" }[] {
  return body.split(/(\{[a-z_]+\}|\[[^\]]+\])/g).filter(Boolean).map((t) => ({ t, kind: t.startsWith("{") ? "field" : t.startsWith("[") ? "note" : "text" }));
}

export const FIELD_LABEL: Record<string, string> = {
  "{first}": "their first name",
  "{portfolio_example}": "a company they backed",
  "{their_city}": "their city",
  "{their_company}": "their company",
};
