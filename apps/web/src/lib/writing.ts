import { isVoice } from "./voice";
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

/** What each kind of campaign asks for, in plain words the writer can use. */
const ASK: Record<Goal, string> = {
  investors: "Ask if they'd like to see the deck, or for 20 minutes next week. Never ask for money in the first email.",
  buyers: "Ask if the project fits what they or their clients are looking for, and offer the floor plans or a short call.",
  customers: "Ask one easy yes/no question about whether the problem is real for them.",
  partners: "Ask if a short call to see whether this fits their clients would be worth it.",
  hiring: "Ask if they'd be open to a short chat; say it's fine if the timing is wrong.",
};

/**
 * The instructions the sending provider uses to write each first email and follow-up.
 * Every rule here is concrete enough to check.
 */
export function writingInstructions(o: { goal: Goal; senderName?: string; company?: string; offer?: string; proof?: string; roomUrl?: string }): string {
  const voice = o.goal === "customers" && isVoice(o.offer ?? "");
  const sender = o.senderName?.trim() || "the sender";
  return [
    `Write like ${sender}${o.company ? ` from ${o.company}` : ""} typing a short note to one person. Plain text only.`,
    "",
    "Structure of the first email:",
    "1. One opening line about them specifically: their public services, locations or recent company news. If nothing real is known, open with why they in particular fit. Never fake a compliment.",
    `2. One or two lines on what ${o.company || "we"} do${o.offer ? ` (${o.offer.slice(0, 220)})` : ""}, in the words a person would use out loud.`,
    o.proof ? `3. One proof point, exactly as stated: ${o.proof.slice(0, 200)}. Never round up or invent numbers.` : "3. One concrete proof point if the brief has one. Never invent numbers, clients or results.",
    voice ? "4. Ask if they would like to hear a sample call. Focus on one incoming call scenario relevant to the business. Never assume calls are missed or claim lost revenue. Only describe features supplied by the agency. Do not request patient or caller data." : `4. ${ASK[o.goal]}`,
    `5. Sign off with the first name only: ${sender.split(/\s+/)[0]}.`,
    "",
    "Rules:",
    `- First email under ${WORDS_FIRST} words. Follow-ups under ${WORDS_FOLLOW} words and they add something new (a number, a question, a relevant detail), never "just following up".`,
    "- Subject line: 2 to 5 words, lowercase except names, no punctuation tricks, no emojis, no 'Re:' or 'Fwd:'. It should look like a colleague wrote it.",
    "- Short sentences. Contractions are fine. One idea per sentence. No bullet points, no bold, no headings.",
    "- No links or attachments in the first email" + (o.roomUrl ? `; from the first follow-up you may add this one link to supporting materials: ${o.roomUrl}` : "") + ".",
    "- Use their first name. Never 'Dear', never their full title.",
    "- No exclamation marks. No em dashes; use a comma or a full stop.",
    `- Never write any of these: ${BANNED_PHRASES.slice(0, 40).map((p) => `"${p}"`).join(", ")}.`,
    "- Don't flatter, don't apologise for writing, don't say you'll keep it short. Just be short.",
    "- If English isn't the reader's first language, keep the wording simple. Write in Arabic only if the brief says the audience writes Arabic.",
  ].filter((l) => l !== undefined).join("\n");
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
