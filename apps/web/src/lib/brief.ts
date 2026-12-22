import { isVoice } from "./voice";
import { allCountries, REGIONS, topMarkets } from "./markets";
import type { Playbook } from "./messages";

export const defaultMarket: Record<Playbook, string> = { raise: "US", re_buyers: "gcc", re_partners: "IN", customers: "US", partners: "US" };
export const markets = [...topMarkets(), ...REGIONS, ...allCountries()];

const places = [
  ...markets.map(({ id, label }) => [label.toLowerCase(), id]),
  ["dubai", "AE"], ["abu dhabi", "AE"], ["uae", "AE"], ["gcc", "gcc"],
  ["uk", "GB"], ["usa", "US"], ["saudi", "SA"], ["gulf", "gcc"],
].sort(([a], [b]) => b.length - a.length);

// City hints only apply when the brief has no explicit country or region.
const cities = [
  ["london", "GB"], ["riyadh", "SA"], ["jeddah", "SA"], ["doha", "QA"],
  ["berlin", "DE"], ["munich", "DE"], ["paris", "FR"], ["amsterdam", "NL"],
  ["toronto", "CA"], ["vancouver", "CA"], ["sydney", "AU"], ["melbourne", "AU"],
  ["karachi", "PK"], ["lahore", "PK"], ["islamabad", "PK"],
];

// Suggest editable defaults only. The search provider still interprets the actual brief.
export function suggestBrief(text: string, fallback: Playbook = "customers", selected?: Playbook) {
  const q = text.toLowerCase();
  const realEstate = /\b(apartments?|villas?|property|properties|real estate|condos?|off-plan|brokerages?)\b/.test(q);
  const partners = /\b(brokers?|brokerages?|resellers?|distributors?|partners?|partnerships?|referrals?|channel partners?)\b/.test(q);
  let book = fallback;
  if (isVoice(text)) book = "customers";
  else if (realEstate && partners) book = "re_partners";
  else if (/\b(fundrais\w*|raising|raise capital|raise money|seed round|series a|angel investors?|venture capital|vcs?)\b/.test(q)) book = "raise";
  else if (realEstate && /\b(sell\w*|buyers?|investors?|listing|off-plan)\b/.test(q)) book = "re_buyers";
  else if (/\b(investors?|funding|seed)\b/.test(q)) book = "raise";
  else if (partners) book = "partners";
  else if (/\b(customers?|clients?|sales|leads?|sell|buyers?|demos?)\b/.test(q)) book = "customers";

  if (selected) book = selected;
  const words = " " + q.replace(/[^\p{L}\p{N}-]+/gu, " ") + " ";
  const location = places.find(([name]) => words.includes(" " + name + " "));
  const city = cities.find(([name]) => words.replaceAll("-", " ").includes(" " + name + " "));
  const market = location?.[1] ?? (/\bUS\b|\bU\.S\./.test(text) ? "US" : city?.[1] ?? defaultMarket[book]);
  const stage = /\bpre[ -]?seed\b/.test(q) ? "Pre-seed" : /\bseries a\b/.test(q) ? "Series A" : "Seed";
  return { book, market, stage };
}

// A one-use handoff between client routes. Keep private briefs out of URLs and browser history.
let pending: { text: string; owner: string; project: string } | null = null;
export function handOffBrief(text: string, owner: string, project: string) {
  pending = { text, owner, project };
}
export function takeBrief(owner: string, project: string) {
  const value = pending;
  pending = null;
  return value?.owner === owner && value.project === project ? value.text : "";
}

const ASK = /^(?:please\s+)?(?:(?:i|we)(?:['’]re| are| am|['’]m)?\s+(?:want|need|would like|looking|trying|hoping)\s+(?:to\s+)?(?:for\s+)?)?(?:find|reach|reach out to|email|contact|target|meet|connect with|get in front of|talk to)\s+(?:me\s+|us\s+)?/i;

/** "Find clinic owners in Texas. We text patients back." → who to reach, and what is offered. */
export function splitBrief(text: string): { audience: string; offer: string } {
  const lines = text.trim().split(/(?<=[.!?])\s+|\n+/).map((x) => x.trim()).filter(Boolean);
  const i = lines.findIndex((x) => ASK.test(x));
  const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
  if (i < 0) {
    const m = text.match(/\bwant (?:to (?:reach|meet|email|partner with|work with)|referrals from) ([^.!?\n]{3,120})/i);
    return { audience: m ? cap(m[1].trim()) : "", offer: text.trim() };
  }
  const who = lines[i].replace(ASK, "").replace(/[.!?]+$/, "").trim();
  return { audience: cap(who), offer: lines.filter((_, n) => n !== i).join(" ") };
}
