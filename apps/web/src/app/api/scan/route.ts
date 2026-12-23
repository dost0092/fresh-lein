import { productDomain } from "@/lib/productDomain";
import { isClosedDomain, scan, type ScanEvent } from "@/lib/scan";
import { clientIp } from "@/lib/siteBlock";

// Public website scan (see lib/scan.ts). Streams one JSON object per line as each step finishes,
// so the page can animate step by step. Limited per visitor address, and a domain scanned in the
// last few hours is replayed from memory instead of being searched again.

export const runtime = "nodejs";
export const maxDuration = 90;
export const dynamic = "force-dynamic";

const WINDOW = 15 * 60_000;
const PER_WINDOW = 12;
const hits = new Map<string, number[]>();
const cache = new Map<string, { at: number; events: ScanEvent[] }>();
const CACHE_MS = 6 * 3600_000;

function allowed(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter(t => now - t < WINDOW);
  if (list.length >= PER_WINDOW) return false;
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return true;
}

const line = (e: ScanEvent) => JSON.stringify(e) + "\n";
const reply = (e: ScanEvent, status = 200) => new Response(line(e), { status, headers: { "Content-Type": "application/x-ndjson" } });

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const domain = productDomain(typeof body?.site === "string" ? body.site : "");
  if (!domain) return reply({ step: "error", message: "Enter a public website like yourcompany.com." }, 400);
  if (isClosedDomain(domain)) return reply({ step: "error", closed: true, message: `We don’t scan ${domain}. Enter your own company’s website and we’ll find who to contact.` }, 403);

  // One line from the visitor, for a website nobody can read. Plain text only, never cached.
  const about = typeof body?.about === "string" ? body.about.replace(/[<>\s]+/g, " ").trim().slice(0, 300).replace(/^\p{Ll}/u, (c: string) => c.toUpperCase()) : "";
  const hit = about ? undefined : cache.get(domain);
  const fresh = hit && Date.now() - hit.at < CACHE_MS ? hit.events : null;
  if (!fresh && !allowed(clientIp(req.headers) || "unknown")) {
    return reply({ step: "error", message: "That's a lot of scans in a few minutes. Try again shortly, or book a demo and we'll run it with you." }, 429);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(ctl) {
      const send = (e: ScanEvent) => { if (!req.signal.aborted) ctl.enqueue(enc.encode(line(e))); };
      try {
        if (fresh) {
          // The page paces what it shows, so replay everything at once.
          for (const e of fresh) send(e);
        } else {
          const events: ScanEvent[] = [];
          const log = (text: string) => { const e: ScanEvent = { step: "log", text }; events.push(e); send(e); };
          for await (const e of scan(domain, about, log)) { events.push(e); send(e); }
          const incomplete = events.some(e => (e.step === "companies" || e.step === "people") && !e.live);
          if (!about && !incomplete && events.at(-1)?.step === "done") {
            cache.set(domain, { at: Date.now(), events });
            if (cache.size > 500) cache.delete(cache.keys().next().value as string);
          }
        }
      } catch (e) {
        console.error("[scan] failed:", (e as Error).message);
        send({ step: "error", message: "The scan stopped partway. Try again, or book a demo and we'll run it with you." });
      } finally {
        if (!req.signal.aborted) ctl.close();
      }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
