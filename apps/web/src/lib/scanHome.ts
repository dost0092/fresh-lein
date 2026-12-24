import "server-only";
import { get } from "node:https";
import { get as getPlain } from "node:http";
import { lookup as resolveHost } from "node:dns";
import { BlockList, isIPv4 } from "node:net";
import { productDomain } from "./productDomain";
import { isClosedDomain } from "./closedDomains";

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

/** A public web address on a normal port. Redirects may lead to a new brand or country domain. */
function publicUrl(url: URL) {
  return (url.protocol === "https:" || url.protocol === "http:") && !url.port && !url.username && !url.password
    && Boolean(productDomain(url.hostname)) && !isClosedDomain(url.hostname);
}

/** The site answered, but asked us not to read it (or to slow down). We don't try another way in. */
export class Refused extends Error {}

function decodePage(body: Buffer, type: string) {
  const label = type.match(/charset=["']?([\w-]+)/i)?.[1] ?? body.subarray(0, 2048).toString("latin1").match(/<meta[^>]+charset=["']?([\w-]+)/i)?.[1] ?? "utf-8";
  try { return new TextDecoder(label).decode(body); } catch { return body.toString("utf8"); }
}

// Our own reader connects to the validated address itself. Every redirect is
// re-checked and no cookies, caller headers or credentials are forwarded.
function read(url: URL, signal: AbortSignal, redirects = 0): Promise<Home | null> {
  return new Promise((resolve, reject) => {
    if (!publicUrl(url) || redirects > 6) return resolve(null);
    const req = (url.protocol === "http:" ? getPlain : get)(url, {
      agent: false, family: 4, signal, headers: { "User-Agent": "FreshLienScan/1.0 (+https://freshlien.com)", Accept: "text/html,application/xhtml+xml", "Accept-Language": "en,*;q=0.5" },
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
        try { resolve(read(new URL(res.headers.location, url), signal, redirects + 1)); }
        catch { resolve(null); }
        return;
      }
      if ([401, 403, 429, 451, 503].includes(status)) {
        res.destroy();
        return reject(new Refused("HTTP " + status));
      }
      const type = res.headers["content-type"] ?? "";
      if (status !== 200 || !/text\/html|xhtml/.test(type)) {
        res.destroy();
        return resolve(null);
      }
      const chunks: Buffer[] = [];
      let size = 0;
      const finish = () => resolve({ html: decodePage(Buffer.concat(chunks), type), url: url.href });
      // A page that stalls halfway is still worth reading.
      res.on("error", e => (size > 2000 ? finish() : reject(e)));
      res.on("data", (chunk: Buffer) => {
        chunks.push(chunk);
        size += chunk.length;
        if (size >= 1_500_000) { finish(); res.destroy(); }
      });
      res.once("end", finish);
    });
    req.once("error", reject);
  });
}

/** Rough count of readable words, to tell a real page from an empty JavaScript shell. */
export const pageText = (html: string) => html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

async function loadHome(domain: string): Promise<Home | null> {
  if (!domain || productDomain(domain) !== domain) return null;
  // Our own reader first: it is free and takes about a second.
  let shell: Home | null = null, refused = false;
  const budget = Date.now() + 9000;
  for (const start of ["https://" + domain, "https://www." + domain, "http://" + domain]) {
    if (Date.now() > budget - 1000) break;
    try {
      const home = await read(new URL(start), AbortSignal.timeout(Math.min(6000, budget - Date.now())));
      if (home && pageText(home.html).length >= 300) return home;
      shell ??= home;
      if (home) break;
    } catch (e) {
      if (e instanceof Refused) { refused = true; break; }
      /* No usable public page at this address. */
    }
  }
  // JavaScript-only or slow homepage: a real browser can render it. Never for a site that refused us.
  const token = (process.env.APIFY_API_TOKEN || process.env.APIFY_TOKEN || "").trim();
  if (!refused && token && !token.includes("*")) {
    try {
      const page = await crawl(shell ? productDomain(new URL(shell.url).hostname) || domain : domain, token);
      if (page) return { ...page, html: shell?.html ?? "" };
    } catch { console.warn("[scan] Crawler unavailable. Using the homepage reader."); }
  }
  return shell;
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

const WORTH = /\/(?:our-|all-)?(?:about(?:-us)?|company|who-we-are|what-we-do|products?|platform|features|solutions?|services?|how-it-works|industries|customers|use-cases)\/?$/i;

/** The two inner pages that say most about a business, linked from its own homepage. A refusal is final. */
export async function readInner(home: Home): Promise<{ name: string; text: string }[]> {
  const base = new URL(home.url), links = new Map<string, URL>();
  for (const m of home.html.matchAll(/<a\b[^>]*\bhref=(?:"([^"#?]+)|'([^'#?]+))/gi)) {
    try {
      const url = new URL(m[1] ?? m[2], base);
      if (url.hostname === base.hostname && url.pathname !== base.pathname && url.pathname.split("/").filter(Boolean).length <= 2 && WORTH.test(url.pathname)) links.set(url.pathname.replace(/\/$/, ""), url);
    } catch { /* not a web address */ }
  }
  const about = [...links.values()].find(u => /about|company|who-we-are/i.test(u.pathname));
  const offer = [...links.values()].find(u => !/about|company|who-we-are|customers/i.test(u.pathname)) ?? [...links.values()].find(u => u !== about);
  const pages = await Promise.all([offer, about].filter((u): u is URL => Boolean(u)).map(async url => {
    const page = await read(url, AbortSignal.timeout(4000)).catch(() => null);
    const text = page ? pageText(page.html) : "";
    return text.length > 200 ? { name: url.pathname.split("/").filter(Boolean).pop()!.replace(/[-_]/g, " "), text: text.slice(0, 2500) } : null;
  }));
  return pages.filter(p => p !== null);
}
