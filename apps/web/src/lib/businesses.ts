import "server-only";
import data from "./businesses.json";
import { BUYERS, buyerKind } from "./buyers";
import { countryName, findMarket, REGIONS } from "./markets";
import { suggestBrief } from "./brief";
import type { Company, Segment } from "./scan";

// Real businesses with a public website, from OpenStreetMap (ODbL). A small extract ships with
// the app (scripts/build-businesses.py), so the scan can show examples without a paid search.
const all = data as unknown as Record<string, Partial<Record<string, [name: string, domain: string, city: string][]>>>;

export function businessesFor(seg: Segment, country: string | undefined, not: string): Company[] {
  const kind = buyerKind(seg.name, seg.search);
  if (!kind) return [];
  const named = findMarket(suggestBrief("customers in " + seg.geography).market)?.countries ?? [];
  // The segment's market, the website's own country, then neighbours. Every row shows its city.
  const near = [...named, country ?? ""].flatMap(c => REGIONS.filter(r => r.countries.includes(c)).flatMap(r => r.countries));
  const cc = [...named, country ?? "", ...near, "US"].find(c => all[c]?.[kind]?.length);
  if (!cc) return [];
  return all[cc][kind]!.filter(([, domain]) => domain !== not).slice(0, 8)
    .map(([name, domain, city]) => ({ name, domain, description: "", industry: BUYERS[kind].name, location: `${city}, ${countryName(cc)}`, size: "" }));
}
