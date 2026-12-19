import "server-only";

/**
 * Apify reads a web page in a real browser, for sites that block or hide content from a plain
 * fetch (bot protection, pages that only render with JavaScript). It is only a fallback: the
 * website scan tries its own fetch first, and calls Apify only when that read came back empty.
 * Needs APIFY_API_TOKEN; without it the scan simply skips this step.
 */
export const hasApify = () => Boolean(process.env.APIFY_API_TOKEN);

export type ApifyPage = { url: string; title: string; description: string; markdown: string };

type RagItem = {
  metadata?: { url?: string; title?: string; description?: string };
  markdown?: string;
  crawl?: { httpStatusCode?: number };
};

/** Reads one page with Apify's RAG Web Browser actor. Returns null on any failure. */
export async function readPageWithApify(url: string): Promise<ApifyPage | null> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch("https://api.apify.com/v2/acts/apify~rag-web-browser/run-sync-get-dataset-items?timeout=35&memory=2048", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        query: url,
        maxResults: 1,
        outputFormats: ["markdown"],
        scrapingTool: "browser-playwright",
        requestTimeoutSecs: 30,
        dynamicContentWaitSecs: 5,
        maxRequestRetries: 1,
        removeCookieWarnings: true,
        proxyConfiguration: { useApifyProxy: true },
      }),
      signal: AbortSignal.timeout(40_000),
      cache: "no-store",
    });
    if (!res.ok) {
      // Apify's error body names the problem (bad token, plan limit, timeout); it never contains the token.
      console.warn(`[apify] ${url}: HTTP ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
      return null;
    }
    const items = (await res.json()) as RagItem[];
    const item = Array.isArray(items) ? items[0] : null;
    if (!item || (item.crawl?.httpStatusCode ?? 200) >= 400) {
      console.warn(`[apify] ${url}: ${item ? `site answered ${item.crawl?.httpStatusCode}` : "no result"}`);
      return null;
    }
    const markdown = (item.markdown ?? "").slice(0, 40_000);
    if (!markdown.trim() && !item.metadata?.title) {
      console.warn(`[apify] ${url}: empty page`);
      return null;
    }
    console.info(`[apify] ${url}: read ${markdown.length} characters`);
    return {
      url: item.metadata?.url || url,
      title: item.metadata?.title ?? "",
      description: item.metadata?.description ?? "",
      markdown,
    };
  } catch (e) {
    console.warn(`[apify] ${url}: ${e instanceof Error ? e.name + " " + e.message : "failed"}`);
    return null;
  }
}

export type SearchHit = { title: string; description: string; url: string };

/**
 * Looks the website up on Google through Apify's Google Search Results Scraper, which returns
 * search results only and never opens the site, and returns the result for the site itself:
 * its title and the summary Google shows. Used when the homepage blocks readers.
 */
export async function searchSiteWithApify(domain: string): Promise<SearchHit | null> {
  const token = process.env.APIFY_API_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch("https://api.apify.com/v2/acts/apify~google-search-scraper/run-sync-get-dataset-items?timeout=30", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ queries: `site:${domain}`, maxPagesPerQuery: 1, resultsPerPage: 10, countryCode: "us", languageCode: "en", mobileResults: false }),
      signal: AbortSignal.timeout(35_000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.warn(`[apify] search ${domain}: HTTP ${res.status} ${(await res.text().catch(() => "")).slice(0, 300)}`);
      return null;
    }
    type Organic = { title?: string; description?: string; url?: string };
    const pages = (await res.json()) as { organicResults?: Organic[] }[];
    const results = (Array.isArray(pages) ? pages : []).flatMap(p => p.organicResults ?? []);
    const parse = (u?: string) => { try { const x = new URL(u ?? ""); return { host: x.hostname.replace(/^www\./, ""), path: x.pathname }; } catch { return null; } };
    const onSite = results.filter(r => { const x = parse(r.url); return x && (x.host === domain || x.host.endsWith("." + domain)); });
    // The homepage first, then the shortest address on the site.
    const hit = onSite.find(r => parse(r.url)?.path === "/" && parse(r.url)?.host === domain)
      ?? [...onSite].sort((a, b) => (a.url ?? "").length - (b.url ?? "").length)[0];
    if (!hit?.title && !hit?.description) {
      console.warn(`[apify] search ${domain}: ${results.length} results, none for the site (${results.slice(0, 3).map(r => parse(r.url)?.host).join(", ")})`);
      return null;
    }
    console.info(`[apify] search ${domain}: found "${(hit.title ?? "").slice(0, 80)}"`);
    return { title: hit.title ?? "", description: hit.description ?? "", url: hit.url ?? `https://${domain}/` };
  } catch (e) {
    console.warn(`[apify] search ${domain}: ${e instanceof Error ? e.name + " " + e.message : "failed"}`);
    return null;
  }
}
