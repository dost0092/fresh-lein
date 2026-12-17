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

// Suggest editable defaults only. The search provider still interprets the actual brief.
export function suggestBrief(text: string, fallback: Playbook = "customers") {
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

  const words = " " + q.replace(/[^\p{L}\p{N}-]+/gu, " ") + " ";
  const location = places.find(([name]) => words.includes(" " + name + " "));
  const market = location?.[1] ?? (/\bUS\b|\bU\.S\./.test(text) ? "US" : defaultMarket[book]);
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
