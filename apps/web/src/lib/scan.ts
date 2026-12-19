import "server-only";

import type Anthropic from "@anthropic-ai/sdk";
import { hasClaude, runStructured, webFetch, webSearch } from "@/lib/claude";
import { hasCrawl4ai, scrapeWithCrawl4ai, searchSiteWithCrawl4ai } from "@/lib/crawl4ai";
import { wikiFacts } from "@/lib/wiki";
import { explee, hasExplee, type CompaniesFilters, type ExpleeCompany, type ExpleePerson } from "@/lib/explee";
import { productDomain } from "@/lib/productDomain";

// The website scan behind /scan: paste a website, watch FreshLien read it, pick who buys,
// find matching companies and decision makers, and write the first email. Public and free:
// every step is a search (no credits), the model reads only the visitor's own homepage, and
// nothing is sent. Contact details stay hidden until a campaign is launched on a demo.

/** Never scanned, and never shown as a lead (competitors and domains closed to FreshLien). */
const NEVER = ["litehaus.co", "zoneomics.com"];
const extra = () => (process.env.FRESHLIEN_BLOCKED_DOMAINS ?? "").split(",").map(d => d.trim().toLowerCase()).filter(Boolean);
export const isClosedDomain = (domain: string) => {
  const d = domain.toLowerCase();
  return [...NEVER, ...extra()].some(x => d === x || d.endsWith(`.${x}`));
};

export type SiteFacts = {
  domain: string;
  name: string;
  title: string;
  description: string;
  headings: string[];
  text: string;
  logo: string | null;
  // From the company database, when it knows the domain.
  industry: string | null;
  location: string | null;
  size: string | null;
  funding: string | null;
  reachable: boolean;
};

export type Segment = {
  name: string;
  pitch: string;
  pain: string;
  criteria: string[];
  titles: string[];
  geography: string;
  search: string;
};

export type Analysis = {
  product: string;
  oneLiner: string;
  category: string;
  buyerSearches: string[];
  segments: Segment[];
  source: "ai" | "basic";
};

export type Company = { name: string; domain: string; description: string; industry: string; location: string; size: string };
export type Person = { first: string; initial: string; title: string; company: string; companyDomain: string; location: string };
export type Email = { to: string; subject: string; body: string; why: string[] };

export type ScanEvent =
  | { step: "research"; site: SiteFacts }
  | { step: "segments"; analysis: Analysis }
  | { step: "companies"; companies: Company[]; total: number | null; live: boolean; segment: number }
  | { step: "people"; people: Person[]; live: boolean }
  | { step: "email"; email: Email }
  | { step: "done" }
  | { step: "error"; message: string };

// ── 1. Read the website ─────────────────────────────────────

const decode = (s: string) => s
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_, n) => char(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => char(parseInt(n, 16)));
const char = (c: number) => (c > 0 && c < 0x110000 ? String.fromCodePoint(c) : " ");
const clean = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const meta = (html: string, key: string) => {
  const re = new RegExp(`<meta[^>]+(?:name|property)=["']${key}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  return tag ? clean(tag.match(/content=["']([^"']*)["']/i)?.[1] ?? "") : "";
};

async function fetchHome(domain: string): Promise<{ html: string; url: string } | null> {
  for (const url of [`https://${domain}/`, `https://www.${domain}/`]) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; FreshLienScan/1.0; +https://freshlien.com)", Accept: "text/html" },
        redirect: "follow",
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      });
      const final = new URL(res.url || url);
      // Only public websites: never follow a redirect to a bare address or a closed domain.
      if (!res.ok || !productDomain(final.hostname) || isClosedDomain(final.hostname)) continue;
      if (!(res.headers.get("content-type") ?? "").includes("html")) continue;
      const reader = res.body?.getReader();
      if (!reader) continue;
      let html = "";
      const dec = new TextDecoder();
      while (html.length < 600_000) {
        const { done, value } = await reader.read();
        if (done) break;
        html += dec.decode(value, { stream: true });
      }
      reader.cancel().catch(() => {});
      return { html, url: final.toString() };
    } catch { /* try the next address */ }
  }
  return null;
}

export async function readSite(domain: string): Promise<SiteFacts> {
  const [home, record] = await Promise.all([
    fetchHome(domain),
    hasExplee() ? explee.companiesByDomains([domain]).then(r => r.companies?.[0] ?? null).catch(() => null) : Promise.resolve(null),
  ]);
  const html = home?.html ?? "";
  const body = html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ");
  const title = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const headings = [...body.matchAll(/<h([12])[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m => clean(m[2])).filter(h => h.length > 2 && h.length < 160);
  const icon = html.match(/<link[^>]+rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1];
  let logo: string | null = null;
  try { if (icon && home) logo = new URL(icon, home.url).toString(); } catch { /* no logo */ }

  let pageTitle = title, pageDescription = meta(html, "description") || meta(html, "og:description"), pageHeadings = headings, text = clean(body);
  let publicName = "", pageRead = false;
  // Bot-blocked or JavaScript-only homepage. Three free sources at once: Crawl4AI reads the page
  // (this helps JavaScript-only sites), and for sites that refuse readers we take the search
  // result for the domain and its Wikidata/Wikipedia entry instead. We never try to get past a
  // site's bot protection.
  if (text.length < 300) {
    const [page, hit, wiki] = await Promise.all([
      hasCrawl4ai() ? scrapeWithCrawl4ai(home?.url ?? `https://${domain}/`) : Promise.resolve(null),
      hasCrawl4ai() ? searchSiteWithCrawl4ai(domain) : Promise.resolve(null),
      wikiFacts(domain),
    ]);
    // Crawl4AI doesn't report where redirects ended, so check the page's own canonical address.
    const canonical = page?.html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i)?.[0]?.match(/href=["']([^"']+)["']/i)?.[1];
    let closed = false;
    try { closed = Boolean(canonical) && isClosedDomain(new URL(canonical!, `https://${domain}/`).hostname); } catch { closed = false; }
    if (page && !closed) {
      pageRead = true;
      const ph = page.html.replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ");
      const md = page.markdown;
      pageTitle = pageTitle || clean(page.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
      pageDescription = pageDescription || meta(page.html, "description") || meta(page.html, "og:description");
      const htmlHeadings = [...ph.matchAll(/<h([12])[^>]*>([\s\S]*?)<\/h\1>/gi)].map(m => clean(m[2])).filter(h => h.length > 2 && h.length < 160);
      const mdHeadings = [...md.matchAll(/^#{1,2}\s+(.+)$/gm)].map(m => clean(m[1].replace(/[*_`[\]]|\(.*?\)/g, ""))).filter(h => h.length > 2 && h.length < 160);
      if (!pageHeadings.length) pageHeadings = htmlHeadings.length ? htmlHeadings : mdHeadings;
      pageTitle = pageTitle || mdHeadings[0] || "";
      const mdText = clean(md.replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[#*_>`|-]+/g, " "));
      const best = mdText.length >= 100 ? mdText : clean(ph);
      if (best.length > text.length) text = best;
    }
    if (hit) {
      pageTitle = pageTitle || clean(hit.title);
      pageDescription = pageDescription || clean(hit.description);
    }
    if (wiki) {
      publicName = clean(wiki.name);
      const about = clean([wiki.description && wiki.description[0].toUpperCase() + wiki.description.slice(1) + ".", wiki.extract].filter(Boolean).join(" "));
      pageDescription = pageDescription || about.slice(0, 300);
      if (text.length < 300 && about.length > text.length) text = about;
    }
    if (text.length < 300 && !page?.markdown && (pageTitle || pageDescription)) text = clean(`${pageTitle}. ${pageDescription}`);
  }

  return {
    domain,
    name: (meta(html, "og:site_name") || record?.name || publicName || pageTitle.split(/[|–—:-]/)[0]?.trim() || domain).slice(0, 80),
    title: pageTitle.slice(0, 200),
    description: (pageDescription || record?.description || "").slice(0, 500),
    headings: [...new Set(pageHeadings)].slice(0, 14),
    text: text.slice(0, 7000),
    logo: logo && logo.startsWith("https://") ? logo : null,
    industry: record?.industry ?? null,
    location: record?.geo ?? null,
    size: record?.size ?? null,
    funding: record?.funding_last_round_stage ?? null,
    reachable: Boolean(home) || pageRead,
  };
}

// ── 2. Understand the product and pick who buys ─────────────

const SUBMIT: Anthropic.Beta.BetaTool = {
  name: "submit_plan",
  description: "Submit the go-to-market read of this website. Call it exactly once with the final result.",
  strict: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["product", "one_liner", "category", "buyer_searches", "segments"],
    properties: {
      product: { type: "string", description: "Product or company name as the site writes it." },
      one_liner: { type: "string", description: "What it does and for whom, in one plain sentence under 22 words." },
      category: { type: "string", description: "Short category, e.g. 'AI meeting notes for sales teams'." },
      buyer_searches: { type: "array", items: { type: "string" }, description: "4-6 short phrases a buyer would type when looking for this." },
      segments: {
        type: "array",
        description: "Exactly 4 distinct customer segments, best first.",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["name", "pitch", "pain", "criteria", "titles", "geography", "search"],
          properties: {
            name: { type: "string", description: "Segment name, 2-5 words, e.g. 'Seed-stage B2B SaaS'." },
            pitch: { type: "string", description: "One sentence on why this segment buys, under 20 words." },
            pain: { type: "string", description: "The specific problem they have today, under 20 words." },
            criteria: { type: "array", items: { type: "string" }, description: "Exactly 3 checkable company criteria, each under 8 words." },
            titles: { type: "array", items: { type: "string" }, description: "2-4 job titles of the person who decides." },
            geography: { type: "string", description: "Best first market, e.g. 'United States' or 'United Kingdom'." },
            search: { type: "string", description: "One plain-English company search, e.g. 'B2B SaaS startups in the United States with 10-50 employees selling to sales teams'." },
          },
        },
      },
    },
  },
};

export async function analyze(site: SiteFacts): Promise<Analysis> {
  if (hasClaude()) {
    // Many sites block automated readers; then the model looks the company up itself.
    const lookUp = site.text.length < 300;
    try {
      const r = await runStructured<{ product: string; one_liner: string; category: string; buyer_searches: string[]; segments: Segment[] }>({
        system: "You are FreshLien's go-to-market analyst. From a company's homepage you work out what it sells and which customer segments to contact first with cold email. Be concrete and specific to this product; never generic. Use only what the page supports; where it is silent, choose the most plausible buyers for a young startup. Write in plain English without hype. Then call submit_plan.",
        content: [{
          type: "text",
          text: [
            `Website: ${site.domain}`,
            site.title && `Title: ${site.title}`,
            site.description && `Description: ${site.description}`,
            site.industry && `Industry (database): ${site.industry}`,
            site.location && `Location (database): ${site.location}`,
            site.headings.length ? `Headings:\n- ${site.headings.join("\n- ")}` : "",
            lookUp ? `The homepage blocked our reader. Use web_fetch on https://${site.domain}/ (and web_search if needed) to learn what this company sells before you answer.` : `Page text:\n${site.text.slice(0, 6000)}`,
          ].filter(Boolean).join("\n\n"),
        }],
        submit: SUBMIT,
        serverTools: lookUp ? [webFetch(2), webSearch(2)] : undefined,
        effort: "low",
        maxSteps: lookUp ? 6 : 2,
      });
      const segments = (r.segments ?? []).slice(0, 4).map(s => ({ ...s, criteria: s.criteria.slice(0, 3), titles: s.titles.slice(0, 4) }));
      if (segments.length) return { product: r.product || site.name, oneLiner: r.one_liner, category: r.category, buyerSearches: r.buyer_searches.slice(0, 6), segments, source: "ai" };
    } catch (e) {
      console.error("[scan] analysis failed:", (e as Error).message);
    }
  }
  return basicAnalysis(site);
}

/** Without the model: a plain plan built from the page's own words. Labelled as such on screen. */
function basicAnalysis(site: SiteFacts): Analysis {
  const about = site.description || site.headings[0] || `${site.name} on ${site.domain}`;
  const short = about.split(/(?<=[.!?])\s/)[0].slice(0, 140);
  const geo = site.location || "United States";
  const make = (name: string, why: string, pain: string, titles: string[], size: string): Segment => ({
    name, pitch: why, pain,
    criteria: [size, `Based in ${geo}`, "Hiring or growing this year"],
    titles,
    geography: geo,
    search: `${name.toLowerCase()} in ${geo} with ${size.toLowerCase()} that could use: ${short}`,
  });
  return {
    product: site.name,
    oneLiner: short,
    category: site.industry || "Software",
    buyerSearches: [],
    segments: [
      make("Early-stage startups", "Small teams adopt new tools fast and the founder decides alone.", "Too few people for the work, so it gets done by hand or not at all.", ["Founder", "CEO"], "10-50 employees"),
      make("Growing tech companies", "New hires and new processes every quarter; they buy to keep up.", "What worked at 20 people breaks at 100.", ["Head of Operations", "VP Sales"], "50-200 employees"),
      make("Agencies and consultancies", "Every hour saved is margin, and they try tools for clients too.", "Billable time lost to repeat work.", ["Managing Director", "Founder"], "10-100 employees"),
      make("Mid-market businesses", "Budget is there; they want proof it works for teams like theirs.", "Old tools and slow processes across many teams.", ["COO", "Head of Operations"], "200-1000 employees"),
    ],
    source: "basic",
  };
}

// ── 3. Find companies, 4. decision makers ───────────────────

const toCompany = (c: ExpleeCompany): Company => ({
  name: c.name || c.domain || "",
  domain: (c.domain || "").replace(/^www\./, ""),
  description: (c.description || "").slice(0, 180),
  industry: c.industry || "",
  location: [c.geo_city, c.geo].filter(Boolean).join(", "),
  size: c.size || "",
});

export async function findCompanies(site: SiteFacts, seg: Segment): Promise<{ companies: Company[]; total: number | null; filters: CompaniesFilters | null }> {
  if (!hasExplee()) return { companies: [], total: null, filters: null };
  const nl = await explee.nlToFilters(seg.search).catch(() => null);
  const filters: CompaniesFilters = { ...(nl?.companies_filters ?? { definition: seg.search }), definition_exclude: site.name };
  const r = await explee.searchCompanies(filters, 14);
  const companies = r.companies.map(toCompany)
    .filter(c => c.name && c.domain && c.domain !== site.domain && !c.domain.endsWith(`.${site.domain}`) && !isClosedDomain(c.domain))
    .slice(0, 8);
  return { companies, total: r.meta?.total ?? null, filters };
}

/** First name and last initial only: a public demo never hands out a full contact. */
const toPerson = (p: ExpleePerson): Person => ({
  first: (p.first_name || "").trim(),
  initial: (p.last_name || "").trim().charAt(0).toUpperCase(),
  title: p.title || "",
  company: p.company_name || "",
  companyDomain: (p.company_domain || "").replace(/^www\./, ""),
  location: [p.company_city, p.geo || p.company_geo].filter(Boolean).join(", "),
});

export async function findPeople(site: SiteFacts, seg: Segment, filters: CompaniesFilters | null): Promise<Person[]> {
  if (!hasExplee()) return [];
  const r = await explee.searchPeople({
    people_filters: { job_titles: seg.titles, people_per_company_limit: 1 },
    company_filters: filters ?? { definition: seg.search },
    page_size: 10,
  });
  return r.people.map(toPerson)
    .filter(p => p.first && p.title && !isClosedDomain(p.companyDomain) && p.companyDomain !== site.domain)
    .slice(0, 6);
}

// ── 5. Write the first email ────────────────────────────────

const EMAIL: Anthropic.Beta.BetaTool = {
  name: "submit_email",
  description: "Submit the first cold email. Call it exactly once.",
  strict: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["subject", "body", "why"],
    properties: {
      subject: { type: "string", description: "Lowercase, 2-6 words, no clickbait." },
      body: { type: "string", description: "Under 90 words. Greeting with the first name, one line that shows you looked at their company, the problem, what the product does about it, one easy yes/no question. Sign as {sender}. No links." },
      why: { type: "array", items: { type: "string" }, description: "2-3 short reasons this person was picked first." },
    },
  },
};

export async function writeEmail(site: SiteFacts, a: Analysis, seg: Segment, person: Person | null, company: Company | null): Promise<Email> {
  const to = person ? `${person.first} ${person.initial}.`.trim() : `A ${seg.titles[0] ?? "founder"}`;
  const first = person?.first || "there";
  if (hasClaude()) {
    try {
      const r = await runStructured<{ subject: string; body: string; why: string[] }>({
        system: "You write short, human cold emails that get replies. Plain text, conversational, specific, no buzzwords, no exclamation marks, no 'I hope this finds you well'. Never invent facts about the recipient beyond what you are given. Then call submit_email.",
        content: [{
          type: "text",
          text: [
            `Sender's product: ${a.product} (${site.domain}) — ${a.oneLiner}`,
            `Segment: ${seg.name}. Pain: ${seg.pain}. Pitch: ${seg.pitch}`,
            person ? `Recipient: ${person.first}, ${person.title} at ${person.company}${person.location ? `, ${person.location}` : ""}` : `Recipient: a ${seg.titles[0] ?? "founder"} at a company in this segment (use "Hi there").`,
            company?.description ? `Their company: ${company.description}` : "",
          ].filter(Boolean).join("\n"),
        }],
        submit: EMAIL,
        effort: "low",
        maxSteps: 2,
      });
      return { to, subject: r.subject, body: r.body.replace(/\{sender\}/g, "{Your name}"), why: r.why.slice(0, 3) };
    } catch (e) {
      console.error("[scan] email failed:", (e as Error).message);
    }
  }
  return {
    to,
    subject: `quick idea for ${person?.company ? person.company.toLowerCase() : "your team"}`,
    body: `Hi ${first},\n\nMost ${seg.name.toLowerCase()} we talk to have the same problem: ${seg.pain.charAt(0).toLowerCase()}${seg.pain.slice(1)}\n\nThat's what ${a.product} is for. ${a.oneLiner.replace(/\.?$/, ".")}\n\nWorth a quick look for ${person?.company || "your team"}?\n\n{Your name}`,
    why: [`${seg.titles[0] ?? "Decision maker"} in the ${seg.name.toLowerCase()} segment`, seg.criteria[0] ?? "Matches the criteria"],
  };
}

// ── The whole scan, as a stream of steps ────────────────────

export async function* scan(domain: string): AsyncGenerator<ScanEvent> {
  const site = await readSite(domain);
  if (!site.reachable && !site.description && !site.industry && !hasClaude()) {
    yield { step: "error", message: `We couldn't open ${domain}. Check the address, or book a demo and we'll do it with you.` };
    return;
  }
  yield { step: "research", site };

  const analysis = await analyze(site);
  yield { step: "segments", analysis };

  // Try the best segment first; if the database finds nothing for it, the next one.
  let companies: Company[] = [];
  let total: number | null = null;
  let filters: CompaniesFilters | null = null;
  let segIndex = 0;
  if (hasExplee()) {
    for (let i = 0; i < Math.min(2, analysis.segments.length); i++) {
      try {
        const r = await findCompanies(site, analysis.segments[i]);
        if (r.companies.length) { ({ companies, total, filters } = r); segIndex = i; break; }
      } catch (e) {
        console.error("[scan] companies failed:", (e as Error).message);
        break;
      }
    }
  }
  yield { step: "companies", companies, total, live: hasExplee(), segment: segIndex };

  const seg = analysis.segments[segIndex];
  let people: Person[] = [];
  if (hasExplee()) {
    try { people = await findPeople(site, seg, filters); } catch (e) { console.error("[scan] people failed:", (e as Error).message); }
  }
  yield { step: "people", people, live: hasExplee() };

  const lead = people[0] ?? null;
  const company = (lead && companies.find(c => c.domain === lead.companyDomain)) || null;
  yield { step: "email", email: await writeEmail(site, analysis, seg, lead, company) };
  yield { step: "done" };
}
