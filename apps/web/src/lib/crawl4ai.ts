import "server-only";

/**
 * Crawl4AI Cloud reads web pages (also JavaScript-only ones) and searches the web. The website
 * scan uses it only as a fallback when its own fetch of a homepage comes back empty, and stays
 * inside the free plan (1,000 credits a month: a page costs 0.1 to 3 credits, a search 1.1,
 * failed calls are free). When the credits run out (HTTP 402) the scan carries on with Wikipedia.
 * Needs CRAWL4AI_API_KEY; without it this step is skipped.
 */
export const hasCrawl4ai = () => Boolean(process.env.CRAWL4AI_API_KEY);

const API = "https://api.crawl4ai.com/tools";

async function call<T>(tool: string, body: object, ms: number): Promise<T | null> {
  const key = process.env.CRAWL4AI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${API}/${tool}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(ms),
      cache: "no-store",
    });
    if (!res.ok) {
      // The error body names the reason (no_credit, rate_limited, timeout); it never contains the key.
      console.warn(`[crawl4ai] ${tool}: HTTP ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.warn(`[crawl4ai] ${tool}: ${e instanceof Error ? e.name + " " + e.message : "failed"}`);
    return null;
  }
}

export type CrawlPage = { html: string; markdown: string };

/** Reads one page. Returns null when the page could not be read. */
export async function scrapeWithCrawl4ai(url: string): Promise<CrawlPage | null> {
  const r = await call<{ usage?: { credits?: number }; data?: { ok?: boolean; markdown?: string; html?: string; origin_status?: number } }>(
    "scrape", { url, format: "both", engine: "auto", timeout: 45, max_chars: 60_000 }, 50_000);
  const d = r?.data;
  if (!d) return null;
  if (d.ok === false || (!d.markdown?.trim() && !d.html?.trim())) {
    console.warn(`[crawl4ai] scrape ${url}: not read${d.origin_status ? ` (site answered ${d.origin_status})` : ""}`);
    return null;
  }
  console.info(`[crawl4ai] scrape ${url}: read ${d.markdown?.length ?? 0} characters for ${r?.usage?.credits ?? "?"} credits`);
  return { html: (d.html ?? "").slice(0, 600_000), markdown: (d.markdown ?? "").slice(0, 60_000) };
}

export type SearchHit = { title: string; description: string; url: string };

/** Searches the web for the domain and returns the result for the site itself (title and snippet). */
export async function searchSiteWithCrawl4ai(domain: string): Promise<SearchHit | null> {
  const r = await call<{ rows?: { title?: string; url?: string; snippet?: string }[] }>("search", { q: domain, site: domain }, 20_000);
  const rows = r?.rows ?? [];
  const parse = (u?: string) => { try { const x = new URL(u ?? ""); return { host: x.hostname.replace(/^www\./, ""), path: x.pathname }; } catch { return null; } };
  const onSite = rows.filter(x => { const p = parse(x.url); return p && (p.host === domain || p.host.endsWith("." + domain)); });
  // The homepage first, then the shortest address on the site.
  const hit = onSite.find(x => parse(x.url)?.path === "/" && parse(x.url)?.host === domain)
    ?? [...onSite].sort((a, b) => (a.url ?? "").length - (b.url ?? "").length)[0];
  if (!hit?.title && !hit?.snippet) {
    if (r) console.warn(`[crawl4ai] search ${domain}: ${rows.length} results, none for the site`);
    return null;
  }
  console.info(`[crawl4ai] search ${domain}: found "${(hit.title ?? "").slice(0, 80)}"`);
  return { title: hit.title ?? "", description: hit.snippet ?? "", url: hit.url ?? `https://${domain}/` };
}
