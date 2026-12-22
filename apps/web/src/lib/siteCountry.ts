import { countryName } from "./markets";

// Where a business works, from what its own website says: address, domain ending, language, then text.
const ENDINGS: Record<string, string> = { uk: "GB", ie: "IE", au: "AU", ca: "CA", de: "DE", fr: "FR", nl: "NL", ae: "AE", sa: "SA", in: "IN", sg: "SG", es: "ES", it: "IT", pk: "PK", za: "ZA", br: "BR", mx: "MX", tr: "TR", pl: "PL", se: "SE", ch: "CH", at: "AT", be: "BE", pt: "PT", dk: "DK", no: "NO", fi: "FI", nz: "NZ", jp: "JP", kr: "KR", qa: "QA", kw: "KW", bh: "BH", om: "OM", eg: "EG", ng: "NG", ke: "KE", my: "MY", id: "ID", ph: "PH", th: "TH", vn: "VN", us: "US", bd: "BD", lk: "LK", gr: "GR", cz: "CZ", ro: "RO", hu: "HU", cl: "CL", ar: "AR", pe: "PE" };
const PLACES: [RegExp, string][] = [
  [/\b(?:dubai|abu dhabi|sharjah|uae|united arab emirates)\b/i, "AE"], [/\b(?:riyadh|jeddah|saudi arabia|ksa)\b/i, "SA"],
  [/\b(?:london|manchester|leeds|birmingham|glasgow|edinburgh|uk|united kingdom|england)\b/i, "GB"], [/\b(?:toronto|vancouver|canada)\b/i, "CA"], [/\b(?:sydney|melbourne|australia)\b/i, "AU"],
  [/\b(?:karachi|lahore|islamabad|pakistan)\b/i, "PK"], [/\b(?:mumbai|bengaluru|bangalore|delhi|india)\b/i, "IN"], [/\bsingapore\b/i, "SG"], [/\b(?:dublin|ireland)\b/i, "IE"],
];

/** The one country a line of text names, if it names exactly one. */
export function placeIn(text: string): string | undefined {
  const place = PLACES.filter(([re]) => re.test(text));
  return place.length === 1 ? place[0][1] : undefined;
}

export function guessCountry(s: { domain: string; html: string; address: string; text: string }): string | undefined {
  const address = s.address.trim();
  if (/^[A-Z]{2}$/i.test(address)) return address.toUpperCase() === "UK" ? "GB" : address.toUpperCase();
  if (address) { const cc = Object.values(ENDINGS).find(c => countryName(c).toLowerCase() === address.toLowerCase()); if (cc) return cc; }
  const ending = ENDINGS[s.domain.split(".").at(-1)!];
  // .io, .ai, .co and .me say nothing; these do.
  if (ending) return ending;
  const lang = s.html.slice(0, 5000).match(/<html[^>]*\blang=["']?([a-z]{2})(?:[-_]([A-Za-z]{2}))?/i);
  const region = lang?.[2]?.toUpperCase();
  if (region && region !== "US") return region;
  const place = placeIn(s.text.slice(0, 400));
  if (place) return place;
  return ({ de: "DE", fr: "FR", nl: "NL", it: "IT", pl: "PL", sv: "SE", tr: "TR" } as Record<string, string>)[lang?.[1]?.toLowerCase() ?? ""];
}
