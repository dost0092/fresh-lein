import "server-only";
import counts from "./businessCounts.json";
import { BUYERS, buyerKind } from "./buyers";
import { suggestBrief } from "./brief";
import { countryName, findMarket } from "./markets";
import type { Segment } from "./scan";

// How many businesses there are in each suggested group, from official statistics
// (scripts/build-business-counts.py). Never estimated: no figure, no number on the page.
const data = counts as Record<string, Partial<Record<string, number>>>;

export type MarketSize = { total: number; place: string; source: string; groups: { name: string; count: number }[]; /** One per suggested group, in order. Null when there is no official figure. */ each: (number | null)[] };

const SOURCES: Record<string, string> = { US: "US Census Bureau, 2023", GB: "UK Office for National Statistics, 2026" };

export function marketSize(segments: Segment[]): MarketSize | null {
  const market = findMarket(suggestBrief("customers in " + (segments[0]?.geography ?? "")).market);
  const cc = market?.countries.find(c => data[c]);
  if (!cc) return null;
  const each = segments.map(g => { const k = buyerKind(g.name); return (k && data[cc][k]) || null; });
  const kinds = [...new Set(segments.map(g => buyerKind(g.name)))];
  const groups = kinds.flatMap(k => (k && data[cc][k] ? [{ name: BUYERS[k].name, count: data[cc][k]! }] : []));
  if (!groups.length) return null;
  const name = countryName(cc);
  return { total: groups.reduce((n, g) => n + g.count, 0), place: /^United|^Netherlands/.test(name) ? "the " + name : name, source: SOURCES[cc] ?? "Eurostat, 2023", groups, each };
}
