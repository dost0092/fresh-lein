// Every market the sending provider can search: all countries (ISO 3166-1 alpha-2) and all
// industry sectors (NACE Rev. 2 sections). The important ones are listed first.

export type Market = { id: string; label: string; countries: string[]; note?: string };
export type Industry = { id: string; label: string; nace: string };

/** The biggest outreach markets, in order. */
export const TOP_MARKETS = ["US", "GB", "CA", "AU", "DE", "FR", "NL", "AE", "SA", "IN", "SG", "ES"];

export const REGIONS: Market[] = [
  { id: "worldwide", label: "Worldwide", countries: [], note: "Every country" },
  { id: "north-america", label: "North America", countries: ["US", "CA"] },
  { id: "europe", label: "Europe", countries: ["GB", "DE", "FR", "NL", "ES", "IT", "IE", "SE", "DK", "NO", "FI", "BE", "CH", "AT", "PT", "PL", "CZ", "LU"] },
  { id: "dach", label: "DACH", countries: ["DE", "AT", "CH"] },
  { id: "nordics", label: "Nordics", countries: ["SE", "DK", "NO", "FI", "IS"] },
  { id: "gcc", label: "Gulf (GCC)", countries: ["AE", "SA", "QA", "KW", "BH", "OM"] },
  { id: "apac", label: "Asia Pacific", countries: ["AU", "NZ", "SG", "JP", "KR", "HK", "IN", "MY", "ID", "PH", "TH", "VN"] },
  { id: "latam", label: "Latin America", countries: ["BR", "MX", "AR", "CL", "CO", "PE", "UY"] },
  { id: "africa", label: "Africa", countries: ["ZA", "NG", "KE", "EG", "MA", "GH"] },
];

const ALL_CODES = (
  "AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ " +
  "DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ " +
  "OM PA PE PF PG PH PK PL PM PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
  "UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW"
).split(" ");

let names: Intl.DisplayNames | null = null;
export function countryName(code: string): string {
  try {
    names ??= new Intl.DisplayNames(["en"], { type: "region" });
    return names.of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
}

export const countryMarket = (code: string): Market => ({ id: code, label: countryName(code), countries: [code] });

/** All countries, A–Z by name, top markets excluded (they're listed first). */
export function allCountries(): Market[] {
  return ALL_CODES.filter((c) => !TOP_MARKETS.includes(c)).map(countryMarket).sort((a, b) => a.label.localeCompare(b.label));
}

export const topMarkets = (): Market[] => TOP_MARKETS.map(countryMarket);

export function findMarket(id: string): Market | undefined {
  return REGIONS.find((r) => r.id === id) ?? (ALL_CODES.includes(id) ? countryMarket(id) : undefined);
}

/** Industry sectors: the most-requested first, then the rest. */
export const TOP_INDUSTRIES: Industry[] = [
  { id: "software", label: "Software & IT", nace: "J" },
  { id: "finance", label: "Finance & insurance", nace: "K" },
  { id: "real-estate", label: "Real estate", nace: "L" },
  { id: "health", label: "Healthcare", nace: "Q" },
  { id: "services", label: "Professional services", nace: "M" },
  { id: "manufacturing", label: "Manufacturing", nace: "C" },
  { id: "retail", label: "Retail & e-commerce", nace: "G" },
  { id: "construction", label: "Construction", nace: "F" },
  { id: "logistics", label: "Logistics & transport", nace: "H" },
];
export const MORE_INDUSTRIES: Industry[] = [
  { id: "energy", label: "Energy & utilities", nace: "D" },
  { id: "education", label: "Education", nace: "P" },
  { id: "hospitality", label: "Hotels & restaurants", nace: "I" },
  { id: "media", label: "Arts, media & entertainment", nace: "R" },
  { id: "admin", label: "Business support services", nace: "N" },
  { id: "agriculture", label: "Agriculture & food production", nace: "A" },
  { id: "mining", label: "Mining & resources", nace: "B" },
  { id: "water", label: "Water & waste", nace: "E" },
  { id: "public", label: "Government & public sector", nace: "O" },
  { id: "other", label: "Other services", nace: "S" },
];
export const findIndustry = (id: string) => [...TOP_INDUSTRIES, ...MORE_INDUSTRIES].find((i) => i.id === id);

/** What the client sends with a message: the picked market and industry. */
export type Scope = { market?: string; industry?: string };
