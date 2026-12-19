import "server-only";

/**
 * Public facts about a company from Wikidata and Wikipedia, found by its official website.
 * Used by the website scan when the homepage itself can't be read (bot protection), so we
 * describe the company from public records instead of trying to get past the block. Free, no key.
 */
export type WikiFacts = { name: string; description: string; extract: string };

const UA = { "User-Agent": "FreshLienScan/1.0 (https://freshlien.com)" };

export async function wikiFacts(domain: string): Promise<WikiFacts | null> {
  const sites = ["https://", "http://"].flatMap(p => ["", "www."].flatMap(w => ["", "/"].map(s => `<${p}${w}${domain}${s}>`))).join(" ");
  const query = `SELECT ?label ?desc ?article WHERE { VALUES ?site { ${sites} } ?item wdt:P856 ?site .
    OPTIONAL { ?item rdfs:label ?label FILTER(LANG(?label) = "en") }
    OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en") }
    OPTIONAL { ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> } } LIMIT 1`;
  try {
    const res = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(query), {
      headers: { ...UA, Accept: "application/sparql-results+json" },
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const row = ((await res.json()) as { results?: { bindings?: Record<string, { value: string }>[] } }).results?.bindings?.[0];
    if (!row) return null;
    let extract = "";
    const article = row.article?.value;
    if (article?.startsWith("https://en.wikipedia.org/wiki/")) {
      const title = article.slice("https://en.wikipedia.org/wiki/".length);
      const sum = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`, { headers: UA, signal: AbortSignal.timeout(5000), cache: "no-store" })
        .then(r => (r.ok ? (r.json() as Promise<{ extract?: string }>) : null))
        .catch(() => null);
      extract = sum?.extract ?? "";
    }
    return { name: row.label?.value ?? "", description: row.desc?.value ?? "", extract: extract.slice(0, 3000) };
  } catch {
    return null;
  }
}
