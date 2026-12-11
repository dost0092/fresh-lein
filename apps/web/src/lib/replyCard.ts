import type { Reply } from "./types";

// What a locked reply shows: what they want, never who they are.
// Every sentence comes from the fixed phrases below, plus amounts. Nothing is quoted, and a
// line that would carry any part of the person's name, firm, email or domain is dropped.
// Computed from the reply on read: nothing is stored and no model is called.

const SENIORITY: [RegExp, string][] = [
  [/managing partner/i, "A managing partner"], [/general partner/i, "A general partner"], [/venture partner/i, "A venture partner"],
  [/\bpartner\b/i, "A partner"], [/\bprincipal\b/i, "A principal"], [/managing director|\bmd\b/i, "A managing director"],
  [/investment (director|manager)/i, "An investment director"], [/head of acquisitions|acquisitions/i, "An acquisitions lead"],
  [/\bdirector\b/i, "A director"], [/\bassociate\b/i, "An associate"], [/\banalyst\b/i, "An analyst"],
  [/family office/i, "A family office principal"], [/angel/i, "An angel investor"], [/broker|agent|realtor/i, "A property broker"],
  [/founder|ceo|owner/i, "A founder"],
];
const FIRMS: [RegExp, string][] = [
  [/family office/i, "at a family office"], [/pre[- ]?seed|seed fund/i, "at a seed fund"], [/growth (fund|equity)/i, "at a growth fund"],
  [/buy[- ]?out|private equity/i, "at a private equity firm"], [/venture|vc\b/i, "at a venture fund"], [/brokerage|real estate|realty|properties/i, "at a property firm"],
  [/wealth|private bank/i, "at a wealth manager"], [/accelerator|incubator/i, "at an accelerator"],
];
const ASKS: [RegExp, string][] = [
  [/deck|pitch|presentation|one.?pager/i, "They asked for your deck."],
  [/financials|p&l|numbers|model/i, "They asked for your financials."],
  [/\barr\b|recurring revenue|\bmrr\b/i, "They asked about your revenue."],
  [/traction|customers|growth/i, "They asked about traction."],
  [/valuation|cap\b|pre-money|post-money/i, "They asked about the valuation."],
  [/how much|raise size|raising\b/i, "They asked how much you're raising."],
  [/team|founders|background/i, "They asked about the team."],
  [/data ?room/i, "They asked for data room access."],
  [/floor ?plan|brochure|photos|site visit|viewing/i, "They asked for the property details."],
  [/price|asking|yield|cap rate|roi|return/i, "They asked about price and returns."],
  [/payment plan|handover|off.?plan/i, "They asked about payment plan and handover."],
  [/commission|referral|split/i, "They asked about commission."],
  [/call|meet|chat|calendar|zoom|time next|slot/i, "They proposed a call."],
];
const LANGS: [string, RegExp][] = [
  ["Arabic", /[؀-ۿ]/], ["French", /\b(bonjour|merci|nous|vous|cordialement)\b/i], ["German", /\b(danke|grüße|gerne|wir|ihre)\b/i],
  ["Spanish", /\b(hola|gracias|saludos|podemos)\b/i],
];
const MONEY = /([£$€]|aed\s?|usd\s?)\s?(\d+(?:[.,]\d+)?)\s?(k|m|mm|mn|million|bn)?\b/gi;

function amount(m: RegExpMatchArray): string {
  const cur = /aed/i.test(m[1]) ? "AED " : /usd/i.test(m[1]) ? "$" : m[1];
  const unit = (m[3] ?? "").toLowerCase();
  return `${cur}${m[2]}${unit.startsWith("m") ? "M" : unit === "k" ? "k" : unit === "bn" ? "B" : ""}`;
}

export type ReplyCard = { who: string; facts: string[]; meta: string };

export function replyCard(r: Reply): ReplyCard {
  const text = r.body || "";
  const title = r.title ?? "";
  const role = SENIORITY.find(([re]) => re.test(title))?.[1] ?? (r.sentiment === "interested" ? "Someone you wrote to" : "A contact");
  const firm = FIRMS.find(([re]) => re.test(`${title} ${text}`))?.[1] ?? "";

  const facts: string[] = [];
  const money = [...text.matchAll(MONEY)].map(amount).slice(0, 2);
  if (money.length === 2 && /ticket|invest|cheque|check|between|range/i.test(text)) facts.push(`Invests ${money[0]} to ${money[1]} per deal.`);
  else if (money.length === 1 && /ticket|invest|cheque|check|budget/i.test(text)) facts.push(`Mentioned a budget around ${money[0]}.`);
  for (const [re, line] of ASKS) if (re.test(text) && !facts.includes(line)) facts.push(line);
  if (r.sentiment === "not_now") facts.push("They said not right now.");
  if (/how did you get|spam|remove me/i.test(text)) facts.push("They asked how you got their address.");

  // Nothing that points at who they are.
  const tokens = [r.name, r.company, r.email, (r.email ?? "").split("@")[1]]
    .flatMap((v) => (v ?? "").toLowerCase().split(/[\s@.,]+/)).filter((t) => t.length > 2);
  const safe = facts.filter((f) => !tokens.some((t) => f.toLowerCase().includes(t))).slice(0, 4);
  if (!safe.length) safe.push(r.sentiment === "question" ? "They asked a question." : r.sentiment === "interested" ? "They want to hear more." : "They replied.");

  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const lang = LANGS.find(([, re]) => re.test(text))?.[0];
  return { who: `${role}${firm ? ` ${firm}` : ""}`, facts: safe, meta: [lang ? `In ${lang}` : null, `${words} words`].filter(Boolean).join(" · ") };
}
