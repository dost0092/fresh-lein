import "server-only";
import { get } from "node:https";
import { lookup as resolveHost } from "node:dns";
import { BlockList, isIPv4 } from "node:net";
import { productDomain } from "./productDomain";

// A homepage is untrusted input. Only the normalized hostname reaches the crawler.
export type Home = { url: string; html: string; text?: string; title?: string; description?: string; headings?: string[] };
const restricted = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24],
  ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const) restricted.addSubnet(address, prefix);
export const publicAddress = (ip: string) => isIPv4(ip) && !restricted.check(ip);

function sameSite(url: URL, domain: string) {
  return url.protocol === "https:" && !url.port && !url.username && !url.password &&
    (url.hostname === domain || url.hostname === "www." + domain);
}

async function crawl(domain: string, token: string): Promise<Home | null> {
  const endpoint = "https://api.apify.com/v2/acts/apify~website-content-crawler/run-sync-get-dataset-items?timeout=24&maxTotalChargeUsd=0.05&limit=1&clean=true&fields=url,crawl,metadata,text,markdown";
  const res = await fetch(endpoint, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(27000), redirect: "error",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({
      startUrls: [{ url: "https://" + domain + "/" }], crawlerType: "playwright:firefox",
      maxCrawlPages: 1, maxCrawlDepth: 0, maxResults: 1, useSitemaps: false,
      respectRobotsTxtFile: true, expandIframes: false, saveMarkdown: true,
      saveHtml: false, saveScreenshots: false, maxRequestRetries: 0,
    }),
  });
  if (!res.ok) throw new Error("Crawler HTTP " + res.status);
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error("Unexpected crawler result");
  const row = rows[0];
  // Empty results can include sites that declined crawling. Don't retry directly.
  if (!row || row.crawl?.httpStatusCode >= 400) return null;
  const url = new URL(row.crawl?.loadedUrl || row.url);
  if (!sameSite(url, domain)) return null;
  const text = (v: unknown) => typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  const markdown = typeof row.markdown === "string" ? row.markdown.slice(0, 32000) : "";
  const headings = [...markdown.matchAll(/^#{1,2}\s+(.+)$/gm)].map(m => text(m[1])).filter(h => h.length > 2 && h.length < 160);
  const title = text(row.metadata?.title);
  const description = text(row.metadata?.description);
  const content = text(row.text) || text(markdown);
  if (!content && !description) return null;
  return { url: url.href, html: "", title, description, text: content.slice(0, 7000), headings };
}

// Direct fallback uses the validated address for the socket itself. Every redirect
// is re-checked and no cookies, caller headers or credentials are forwarded.
function read(url: URL, domain: string, signal: AbortSignal, redirects = 0): Promise<Home | null> {
  return new Promise((resolve, reject) => {
    if (!sameSite(url, domain) || redirects > 3) return resolve(null);
    const req = get(url, {
      agent: false, family: 4, signal, headers: { "User-Agent": "FreshLienScan/1.0 (+https://freshlien.com)", Accept: "text/html" },
      lookup(host, _options, callback) {
        resolveHost(host, { family: 4 }, (error, ip) => {
          if (error || !publicAddress(ip)) return callback(error || new Error("Not a public address"), "", 4);
          callback(null, ip, 4);
        });
      },
    }, res => {
      const status = res.statusCode ?? 0;
      if (status >= 300 && status < 400 && res.headers.location) {
        res.destroy();
        try { resolve(read(new URL(res.headers.location, url), domain, signal, redirects + 1)); }
        catch { resolve(null); }
        return;
      }
      if (status !== 200 || !res.headers["content-type"]?.includes("text/html")) {
        res.destroy();
        return resolve(null);
      }
      let html = "";
      res.setEncoding("utf8");
      res.on("error", reject);
      res.on("data", chunk => {
        html += chunk;
        if (html.length >= 600000) {
          resolve({ html: html.slice(0, 600000), url: url.href });
          res.destroy();
        }
      });
      res.once("end", () => resolve({ html, url: url.href }));
    });
    req.once("error", reject);
  });
}

async function loadHome(domain: string): Promise<Home | null> {
  if (!domain || productDomain(domain) !== domain) return null;
  const token = (process.env.APIFY_API_TOKEN || process.env.APIFY_TOKEN || "").trim();
  if (token && !token.includes("*")) {
    try { return await crawl(domain, token); }
    catch { console.warn("[scan] Crawler unavailable. Using the homepage reader."); }
  }
  for (const host of [domain, "www." + domain]) {
    try {
      const home = await read(new URL("https://" + host), domain, AbortSignal.timeout(4500));
      if (home) return home;
    } catch { /* No usable public page at this address. */ }
  }
  return null;
}

// A double click or a remount should not start another billed crawl.
const pending = new Map<string, Promise<Home | null>>();
// A matching outage should not require another paid crawl on retry.
// Only reuse a successful rendered homepage, never search results or errors.
const recent = new Map<string, { home: Home; until: number }>();
export function fetchHome(domain: string) {
  const cached = recent.get(domain);
  if (cached && cached.until > Date.now()) return Promise.resolve(cached.home);
  recent.delete(domain);
  const active = pending.get(domain);
  if (active) return active;
  const request = loadHome(domain).then(home => {
    if (home?.text && home.text.length >= 300) {
      recent.set(domain, { home, until: Date.now() + 300_000 });
      if (recent.size > 100) recent.delete(recent.keys().next().value as string);
    }
    return home;
  }).finally(() => pending.delete(domain));
  pending.set(domain, request);
  return request;
}
