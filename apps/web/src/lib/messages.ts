import { starters } from "./starters";
import { isVoice, voiceAudience } from "./voice";
// The emails of each playbook, in the shape the live writer uses for every recipient: a greeting, one short
// paragraph that starts with their company, one easy question. {fields} are filled in per person.

export type Playbook = "raise" | "re_buyers" | "re_partners" | "customers" | "partners";
export type Email = { day: number; subject: string; body: string };
export type Fill = {
  company: string; offer: string; sender: string; problem?: string; proof?: string; stage?: string;
  /** From the scan: a question and an ask that fit this group better than the general ones. */
  opening?: string; ask?: string;
};

/** Days between two emails. The provider uses one gap for the whole sequence. */
export const FOLLOW_UP_DAYS = 4;

const firstName = (name: string) => name.trim().split(/\s+/)[0] || "";
/** The first sentence, short enough to say out loud, with a full stop. */
const say = (text = "", max = 170) => {
  const t = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/)[0];
  const cut = t.length <= max ? t : t.slice(0, max).replace(/\s+\S*$/, "").replace(/[,;:]$/, "");
  return !cut || /[.!?]$/.test(cut) ? cut : `${cut}.`;
};
/** As many whole sentences as fit. */
const quote = (text = "", max = 200) => {
  const all = text.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  let out = all[0] ?? "";
  for (const x of all.slice(1)) { if (out.length + x.length >= max) break; out += ` ${x}`; }
  return say(out, max) === out || out.length <= max ? (!out || /[.!?]$/.test(out) ? out : `${out}.`) : say(out, max);
};
/** What they do, as a sentence: "Acme: online booking for clinics." unless it already reads as one. */
function pitch(company: string, offer: string) {
  const line = say(offer);
  const own = company && line.toLowerCase().startsWith(company.toLowerCase());
  return !line || !company || own || /^(?:we|i|our|my|the)\b/i.test(line) ? line : `${company}: ${line}`;
}

const ASKS: Record<Playbook, [first: string, second: string, last: string]> = {
  customers: ["Would a short example for {their_company} be useful?", "Do you look after this at {their_company}, or is there someone better to ask?", "I’ll leave it here. If it’s useful later, reply to this email and I’ll send the example."],
  raise: ["Would you like to see the deck?", "Would a one-page summary be easier than the deck?", "Last note from me. If the timing or the stage isn’t right, there’s no need to reply."],
  re_buyers: ["Shall I send the floor plans and prices?", "What would help you decide: floor plans, prices or a viewing?", "Last note from me. If it isn’t a fit now, there’s no need to reply."],
  re_partners: ["Is a short call worth it, to see if this suits your clients?", "Which of your clients would this suit? I can send the pack for them.", "I’ll leave it here. If your clients ask about this later, reply and I’ll send the pack."],
  partners: ["Are you open to a short call about sending each other clients?", "Do your clients ever ask you about this?", "I’ll leave it here. If a client asks about this later, reply and I’ll help."],
};

export function sequence(p: Playbook, f: Fill): Email[] {
  const co = f.company.trim();
  const voice = p === "customers" && isVoice(f.offer) ? voiceAudience(f.offer) : undefined;
  const example = p === "customers" ? starters.find((a) => f.offer && a.brief.includes(f.offer.split(". ")[0])) : undefined;
  const ready = voice ?? example;
  const [ask, second, last] = ASKS[p];
  // They told us the problem in their own words, about someone else. Asked as a question it fits the reader. For partners
  // and buyers the answer is a reason, not something to read back to them: it steers the writer instead.
  const problem = say(f.problem);
  const start = f.opening || (!problem ? "" : p === "customers" ? `Is this true at {their_company} too? ${problem}` : p === "raise" ? problem : "");
  const middle = ready ? ready.opening : [start, pitch(co, f.offer)].filter(Boolean).join(" ");
  const round = p === "raise" ? `We’re raising our ${(f.stage || "seed").toLowerCase().replace("series a", "Series A")} round.` : "";
  const para = ["{about_them}", middle, quote(f.proof), round].filter(Boolean).join(" ");
  const subject = `${co || "Us"} x {their_company}`;
  const mail = (...parts: string[]) => ["Hi {first},", ...parts, firstName(f.sender)].filter(Boolean).join("\n\n");
  return [
    { day: 1, subject, body: mail(para, ready?.ask || f.ask || ask) },
    { day: 1 + FOLLOW_UP_DAYS, subject: `Re: ${subject}`, body: mail(second) },
    { day: 1 + FOLLOW_UP_DAYS * 2, subject: `Re: ${subject}`, body: mail(last) },
  ];
}

/** Splits a template into plain text and {fields} / [notes] so the UI can highlight them. */
export function tokens(body: string): { t: string; kind: "text" | "field" | "note" }[] {
  return body.split(/(\{[a-z_]+\}|\[[^\]]+\])/g).filter(Boolean).map((t) => ({ t, kind: t.startsWith("{") ? "field" : t.startsWith("[") ? "note" : "text" }));
}

export const FIELD_LABEL: Record<string, string> = {
  "{first}": "their first name",
  "{about_them}": "One line about their company.",
  "{their_city}": "their city",
  "{their_company}": "their company",
};
