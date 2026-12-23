import "server-only";

/**
 * Public facts about a company from Wikidata and Wikipedia, found by its official website.
 * Used by the website scan when the homepage itself can't be read (bot protection), so we
 * describe the company from public records instead of trying to get past the block. Free, no key.
 */
export type WikiFacts = { name: string; description: string; extract: string };

const UA = { "User-Agent": "FreshLienScan/1.0 (https://freshlien.com)" };

const summary = (title: string) =>
  fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`, { headers: UA, signal: AbortSignal.timeout(5000), cache: "no-store" })
    .then(r => (r.ok ? (r.json() as Promise<{ extract?: string }>) : null))
    .then(r => r?.extract ?? "").catch(() => "");

type Entity = {
  labels?: { en?: { value: string } }; descriptions?: { en?: { value: string } }; sitelinks?: { enwiki?: { title: string } };
  claims?: { P856?: { mainsnak?: { datavalue?: { value?: unknown } } }[] };
};

/** Some records list a deeper page ("mcdonalds.com/us"). Search by name, then keep only a record whose own website is this domain. */
async function byName(domain: string): Promise<WikiFacts | null> {
  const api = async <T,>(params: Record<string, string>) => {
    const r = await fetch("https://www.wikidata.org/w/api.php?" + new URLSearchParams({ format: "json", ...params }), { headers: UA, signal: AbortSignal.timeout(5000), cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  };
  const found = await api<{ search?: { id: string }[] }>({ action: "wbsearchentities", language: "en", limit: "7", search: domain.split(".")[0].replace(/-/g, " ") });
  const ids = found?.search?.map(x => x.id) ?? [];
  if (!ids.length) return null;
  const all = await api<{ entities?: Record<string, Entity> }>({ action: "wbgetentities", ids: ids.join("|"), props: "labels|descriptions|claims|sitelinks", languages: "en", sitefilter: "enwiki" });
  const host = (v: unknown) => { try { return new URL(String(v)).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const hit = ids.map(id => all?.entities?.[id]).find(e => e?.claims?.P856?.some(c => host(c.mainsnak?.datavalue?.value) === domain));
  if (!hit) return null;
  const title = hit.sitelinks?.enwiki?.title;
  return { name: hit.labels?.en?.value ?? "", description: hit.descriptions?.en?.value ?? "", extract: title ? (await summary(title)).slice(0, 3000) : "" };
}

export async function wikiFacts(domain: string): Promise<WikiFacts | null> {
  // The query service is often busy, so its failure must not end the lookup.
  return await bySite(domain) ?? await byName(domain).catch(() => null);
}

async function bySite(domain: string): Promise<WikiFacts | null> {
  const sites = ["https://", "http://"].flatMap(p => ["", "www."].flatMap(w => ["", "/"].map(s => `<${p}${w}${domain}${s}>`))).join(" ");
  const query = `SELECT ?label ?desc ?article WHERE { VALUES ?site { ${sites} } ?item wdt:P856 ?site .
    OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "en") }
    OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en") }
    OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> } } LIMIT 1`;
  try {
    const res = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query), {
      headers: { ...UA, Accept: "application/sparql-results+json" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const row = ((await res.json()) as { results?: { bindings?: Record<string, { value: string }>[] } }).results?.bindings?.[0];
    if (!row?.desc && !row?.article) return null;
    let extract = "";
    const article = row.article?.value;
    if (article?.startsWith("https://en.wikipedia.org/wiki/")) {
      const title = article.slice("https://en.wikipedia.org/wiki/".length);
      extract = await summary(decodeURIComponent(title));
    }
    return { name: row.label?.value ?? "", description: row.desc?.value ?? "", extract: extract.slice(0, 3000) };
  } catch {
    return null;
  }
}
