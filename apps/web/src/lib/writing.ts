// How FreshLien writes. Used for the sending provider's per-person email instructions,
// for drafted replies, and as a final check before anything is shown or sent.
// The goal: an email a busy partner or broker reads as one person writing to another.

import type { Goal } from "./types";

/** Phrases that mark an email as mass-produced or machine-written. Checked case-insensitively. */
export const BANNED_PHRASES = [
  "i hope this email finds you well", "i hope this finds you well", "hope you're doing well", "hope you are doing well",
  "i came across your profile", "i wanted to reach out", "just reaching out", "reaching out because", "i am reaching out",
  "quick question", "touching base", "circling back", "just following up", "bumping this", "per my last email",
  "i'd love to pick your brain", "pick your brain", "hop on a call", "jump on a call", "would love to connect",
  "leverage", "synergy", "synergies", "game-changer", "game changer", "cutting-edge", "revolutionize", "revolutionary",
  "innovative solution", "seamless", "seamlessly", "unlock", "empower", "elevate", "transform your", "delve",
  "in today's fast-paced", "in today's world", "ever-evolving", "landscape", "robust", "holistic", "best-in-class",
  "world-class", "state-of-the-art", "take your business to the next level", "next level", "skyrocket", "supercharge",
  "i noticed that", "i was impressed by", "your impressive", "as a fellow", "dear sir", "dear madam", "to whom it may concern",
  "no worries if not", "feel free to reach out", "don't hesitate", "do not hesitate", "looking forward to hearing from you",
  "at your earliest convenience", "win-win", "low-hanging fruit", "move the needle", "value proposition",
];

const WORDS_FIRST = 90;
const WORDS_FOLLOW = 60;

/** What each kind of campaign asks for, when the client hasn't approved an email of their own. */
const ASK: Record<Goal, string> = {
  investors: "Ask if they'd like to see the deck.",
  buyers: "Ask if it fits what they're looking for, and offer the floor plans.",
  customers: "Ask one question they can answer with yes, such as whether an example would help.",
  partners: "Ask if a short call is worth it.",
  hiring: "Ask if they're open to a short chat.",
};

/** The provider reads at most this many characters of a brief. */
export const BRIEF_MAX = 3000;

/** Our own blanks in the form the provider fills in, without the name we sign under (it adds that itself). */
export function forProvider(text: string, sender = ""): string {
  const names = new Set([sender.trim(), sender.trim().split(/\s+/)[0]].filter(Boolean).map((x) => x.toLowerCase()));
  const lines = text.trim()
    .replace(/\{first\}/g, "{{first_name}}").replace(/\{their_company\}/g, "{{company}}").replace(/\{their_city\}/g, "{{company_city|your city}}")
    .replace(/\{about_them\}/g, "(one true sentence about {{company}})").split("\n");
  while (lines.length > 1 && (!lines.at(-1)!.trim() || names.has(lines.at(-1)!.trim().replace(/[,.]$/, "").toLowerCase()))) lines.pop();
  return lines.join("\n");
}

/**
 * The brief the sending provider writes each first email from. It says only what to do: its writer
 * tends to repeat a phrase it is shown, even one it is told to avoid.
 */
export function writingInstructions(o: { goal: Goal; senderName?: string; company?: string; offer?: string; problem?: string; proof?: string; email?: { subject: string; body: string } }): string {
  const us = o.company?.trim() || "the sender's company";
  const sender = o.senderName?.trim();
  const room = (text = "", max: number) => (text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, "")).trim();
  const rules = [
    `Write as ${sender ? `${sender} at ${us}` : us}, one person writing to another. Plain text, everyday words, short sentences.`,
    "",
    "The first email:",
    '1. Open with "Hi {{first_name}},".',
    "2. Then one short paragraph. Begin with one true, specific thing about their company: what it makes, where it works, or recent public news. Say why that makes the problem below matter to them. Then say in one sentence what we do about it.",
    `3. A blank line, then one easy question. ${o.email ? "Use the question from the approved email." : ASK[o.goal]}`,
    "4. End on the question. The sender's name is added underneath.",
    `Between 40 and 80 words. Subject: ${o.email ? "as in the approved email" : `"${o.company?.trim() || "our company"} x {{company}}"`}. Text only, without links or attachments.`,
    ...(o.goal === "investors" ? ["Name the stage of the round, and leave the amount and the terms for the reply."] : []),
    "",
    "Use only these facts, exactly as written:",
    o.offer ? `What we offer: ${room(o.offer, 500)}` : "",
    o.problem ? `Their problem: ${room(o.problem, 350)}` : "",
    o.proof ? `Proof: ${room(o.proof, 350)}` : "",
  ].filter((l, i, all) => l !== "" || all[i - 1] !== "").join("\n").trim();
  if (!o.email?.body) return rules.slice(0, BRIEF_MAX);
  const head = "\n\nThe client approved this email. Keep its offer, its tone and its question, and write the opening again for each person:\n";
  const mail = `Subject: ${forProvider(o.email.subject)}\n\n${forProvider(o.email.body, sender)}`;
  return rules + head + room(mail, Math.max(0, BRIEF_MAX - rules.length - head.length));
}

/** The brief every follow-up is written from. */
export function followUpInstructions(o: { company?: string; senderName?: string; roomUrl?: string; steps?: { day: number; angle: string }[] }): string {
  const steps = (o.steps ?? []).filter((x) => x.day > 1 && x.angle.trim());
  return [
    'Open with "Hi {{first_name}},". Under 50 words, plain text, in the same thread.',
    "Each follow-up adds one new thing: a detail, an easier question, or a kind way to close the conversation. End on it. The sender's name is added underneath.",
    "Use only facts from the first email and the campaign.",
    o.roomUrl ? `The first follow-up may include this link once: ${o.roomUrl}` : "",
    ...steps.map((x, i) => `\nApproved follow-up ${i + 1}:\n${forProvider(x.angle, o.senderName)}`),
  ].filter(Boolean).join("\n").slice(0, BRIEF_MAX);
}

export type StyleIssue = { kind: "phrase" | "length" | "dash" | "exclaim" | "subject" | "link"; text: string };

/** Flags anything that would make an email read as machine-written. Empty = good to send. */
export function styleIssues(body: string, opts: { subject?: string; followUp?: boolean } = {}): StyleIssue[] {
  const out: StyleIssue[] = [];
  const lower = body.toLowerCase();
  for (const p of BANNED_PHRASES) if (lower.includes(p)) out.push({ kind: "phrase", text: p });
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  const max = opts.followUp ? WORDS_FOLLOW : WORDS_FIRST;
  if (words > max + 20) out.push({ kind: "length", text: `${words} words; keep it under ${max}` });
  if (/[—–]/.test(body)) out.push({ kind: "dash", text: "long dash" });
  if (/!/.test(body)) out.push({ kind: "exclaim", text: "exclamation mark" });
  if (opts.subject && (opts.subject.split(/\s+/).length > 7 || /[!?]{2,}|[A-Z]{4,}/.test(opts.subject))) out.push({ kind: "subject", text: "subject reads like marketing" });
  if (!opts.followUp && /https?:\/\//.test(body)) out.push({ kind: "link", text: "link in a first email" });
  return out;
}

/** Light clean-up for drafts we write ourselves: dashes, exclamations, stock openers. */
export function humanize(text: string): string {
  return text
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/!+/g, ".")
    .replace(/^(i hope (this|you)[^.\n]*[.\n])\s*/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
