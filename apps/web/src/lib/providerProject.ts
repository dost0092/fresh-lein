import "server-only";

import { NEVER } from "./closedDomains";
import { explee, ProviderError } from "./explee";
import { FOLLOW_UP_DAYS } from "./messages";
import { alertOps, bookingLink } from "./notify";
import type { ProviderBrief } from "./providerBrief";
import { supabaseAdmin } from "./supabase/server";

// One provider project per FreshLien project, the way the provider recommends for agencies
// ("one project per client"): each customer's emails go out under their own sender name,
// from their own mailboxes, with replies copied to them and nobody else.
//
// Setup is safe by default, once per project:
//   · the provider's own autopilot agent is turned off, so our launch, budgets and approvals
//     are the only ones that act (with it on, start and budget calls are refused);
//   · AI auto-replies are off: nobody answers an investor or buyer but the customer;
//   · replies are copied to the customer's own sign-up email, never to our provider login;
//   · the campaigns the provider suggests from the website are archived, never sent;
//   · companies we never write to are on the account’s blocked list;
//   · two follow-ups, four days apart, then it stops;
//   · the customer’s booking link is what an answer offers;
//   · live reply events are pointed at this deployment.
// Every step is best effort. A failed step is recorded and retried on the next launch; it
// never blocks the launch itself.

const BLOCKED_LIST = "FreshLien blocked";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const EVENTS = ["hot_lead.received", "reply.received", "lead.erased", "meeting.booked", "meeting.moved", "meeting.canceled"];

type Row = { id: string; owner_id: string; name: string; website: string; summary: string; offer: string; sender_name: string; provider_project_id: number | null; provider_ready_at: string | null };

/** "https://www.acme.com/about" → "acme.com"; empty when it isn't a real domain. */
export function domainFrom(url: string): string {
  const host = url.trim().toLowerCase().replace(/^[a-z]+:\/\//, "").split(/[/?#]/)[0].replace(/^www\./, "").replace(/:\d+$/, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) && !/^(localhost|127\.)/.test(host) ? host : "";
}

/** The provider's login addresses: never shown or kept as a customer's reply CC. */
function providerLogins(): Set<string> {
  return new Set([process.env.EXPLEE_LOGIN_EMAIL, process.env.FRESHLIEN_PROVIDER_LOGIN].filter(Boolean).map((x) => x!.trim().toLowerCase()));
}

/** The reply CC we want: the customer's email added, our logins removed, anything they chose kept. */
export function customerCc(current: string[], ownerEmail: string): string[] {
  const hidden = providerLogins();
  const kept = current.filter((e) => !hidden.has(e.trim().toLowerCase()));
  const own = ownerEmail.trim().toLowerCase();
  if (EMAIL.test(own) && !hidden.has(own) && !kept.some((e) => e.toLowerCase() === own)) kept.push(own);
  return kept.slice(0, 20);
}

async function step(name: string, fn: () => Promise<unknown>, errors: string[]) {
  try { await fn(); } catch (e) { errors.push(`${name}: ${(e as Error).message}`); console.error(`[provider setup] ${name}`, e); }
}

/** The safe defaults above. Idempotent: running it twice changes nothing the second time. */
export async function configureProviderProject(pid: number, o: { ownerEmail: string; senderName: string; ownerId?: string; keepCampaignIds?: string[] }): Promise<string[]> {
  const errors: string[] = [];
  await step("controls", async () => {
    const now = await explee.autopilot(pid);
    const cc = customerCc(now.reply_cc_emails ?? [], o.ownerEmail);
    const same = cc.length === (now.reply_cc_emails ?? []).length && cc.every((x, i) => x === now.reply_cc_emails[i]);
    if (now.autopilot_enabled || now.auto_reply_enabled || !same) {
      await explee.setAutopilot(pid, { autopilot_enabled: false, auto_reply_enabled: false, reply_cc_emails: cc });
    }
  }, errors);
  if (o.senderName.trim()) await step("sender name", () => explee.setSenderName(pid, o.senderName.trim().slice(0, 80)), errors);
  await step("suggested campaigns", async () => {
    // Only campaigns nobody at FreshLien launched, and only ones that never started (the
    // provider's own suggestions sit in `discovery`). Anything we have a record of is kept.
    const keep = new Set(o.keepCampaignIds ?? []);
    const { data: known } = await supabaseAdmin()?.from("campaigns").select("provider_campaign_id").not("provider_campaign_id", "is", null) ?? { data: [] };
    for (const r of known ?? []) keep.add(String(r.provider_campaign_id));
    const { campaigns } = await explee.listCampaigns(pid);
    const suggested = (campaigns ?? []).filter((c) => c.project_id === pid && !keep.has(String(c.id)) && c.status === "discovery");
    for (const c of suggested) await explee.archiveCampaign(c.id).catch((e) => errors.push(`archive ${c.id}: ${(e as Error).message}`));
  }, errors);
  await step("blocked companies", async () => {
    const { lists } = await explee.suppressedCompanyLists();
    if (!lists?.some((l) => l.list === BLOCKED_LIST)) await explee.suppressCompanyList([...NEVER], BLOCKED_LIST);
  }, errors);
  // The two follow-ups people read before approving: four days apart, then it stops.
  await step("follow-ups", () => explee.setFollowUps(pid, { max_touches: 3, delay_days: FOLLOW_UP_DAYS }), errors);
  if (o.ownerId) await step("booking link", async () => {
    const url = await bookingLink(o.ownerId!);
    if (url) await explee.setBookingLink(pid, url);
  }, errors);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (/^https:\/\//.test(site)) {
    await step("live events", async () => {
      const url = `${site}/api/webhooks/provider`;
      const { webhooks } = await explee.listWebhooks(pid);
      if (webhooks?.some((w) => w.url === url)) return;
      const hook = await explee.addWebhook(pid, url, EVENTS);
      await supabaseAdmin()?.from("provider_webhooks").upsert({ id: hook.id, project_id: String(pid), url, secret: hook.secret, events: hook.events });
    }, errors);
  }
  return errors;
}

/** What the client told us about their company, added to what the provider read from the website. */
export async function describeCompany(pid: number, b: Pick<ProviderBrief, "profile" | "facts">): Promise<string[]> {
  const errors: string[] = [];
  await step("company profile", async () => {
    const now = await explee.companyProfile(pid);
    const patch: { company_name?: string; description?: string } = {};
    if (b.profile.company_name && now.company_name !== b.profile.company_name) patch.company_name = b.profile.company_name;
    // Their own words go first; what the provider found stays.
    if (b.profile.description && !now.description.includes(b.profile.description)) patch.description = [b.profile.description, now.description].filter(Boolean).join("\n\n").slice(0, 5000);
    if (Object.keys(patch).length) await explee.setCompanyProfile(pid, patch);
  }, errors);
  await step("reply facts", async () => {
    const { data } = await explee.replyFacts(pid);
    let room = 20 - (data?.length ?? 0);
    for (const f of b.facts) if (room > 0 && !data?.some((x) => x.content.trim() === f.content)) { await explee.addReplyFact(pid, f); room--; }
  }, errors);
  return errors;
}

/**
 * The provider project this FreshLien project sends from: created on first launch from its
 * website (or its description when it has none), set up once, then reused.
 * Throws a plain-English error only when the provider can't build one at all.
 */
export async function ensureProviderProject(projectId: string, ownerEmail: string, fallback: { business: string; customer: string; geo: string }): Promise<number> {
  const db = supabaseAdmin();
  if (!db) throw new Error("Accounts aren't connected on this server yet.");
  const { data } = await db.from("projects")
    .select("id, owner_id, name, website, summary, offer, sender_name, provider_project_id, provider_ready_at")
    .eq("id", projectId).maybeSingle();
  const p = data as Row | null;
  if (!p) throw new Error("That project isn't in your workspace.");

  let pid = p.provider_project_id ? Number(p.provider_project_id) : 0;
  if (pid) {
    // Still there? A project removed on the provider's side is rebuilt.
    const remote = await explee.getProject(pid).catch((e) => (e instanceof ProviderError && e.status === 404 ? null : undefined));
    if (remote === null || remote?.status === "failed") pid = 0;
  }
  if (!pid) {
    const domain = domainFrom(p.website);
    // A website that already has a provider project on this account (from before) is reused,
    // as long as no other FreshLien project is sending from it.
    if (domain) {
      const { projects } = await explee.listProjects().catch(() => ({ projects: [] as { id: number; domain: string; status: string }[] }));
      const same = (projects ?? []).find((x) => domainFrom(x.domain) === domain && x.status !== "failed");
      if (same) {
        const { data: taken } = await db.from("projects").select("id").eq("provider_project_id", same.id).neq("id", p.id).maybeSingle();
        if (!taken) {
          pid = same.id;
          await db.from("projects").update({ provider_project_id: pid, provider_status: "creating", provider_ready_at: null, provider_error: null }).eq("id", p.id);
        }
      }
    }
  }
  if (!pid) {
    const domain = domainFrom(p.website);
    const created = await explee.createProject(domain
      ? { domain, sender_name: p.sender_name || undefined }
      : {
          no_website: {
            business: (p.offer || p.summary || fallback.business || p.name).slice(0, 1000),
            customer: fallback.customer.slice(0, 1000) || "Decision makers who would buy this",
            geo: fallback.geo.slice(0, 300) || "Worldwide",
          },
          sender_name: p.sender_name || undefined,
        });
    pid = created.id;
    // Saved at once, so a retry continues with this project instead of creating another.
    await db.from("projects").update({ provider_project_id: pid, provider_status: "creating", provider_ready_at: null, provider_error: null }).eq("id", p.id);
  }

  // The provider reads the company first (about 1–2 minutes on a new project).
  for (let i = 0; i < 14; i++) {
    const now = await explee.getProject(pid);
    if (now.status === "ready") break;
    if (now.status === "failed") {
      await db.from("projects").update({ provider_project_id: null, provider_status: "failed", provider_error: now.failure_reason ?? "failed" }).eq("id", p.id);
      await alertOps("Provider couldn't build a sending project", { project: p.id, provider_project: pid, reason: now.failure_reason ?? "unknown" });
      throw new Error("We couldn't read enough about your company to set up sending. Add a short description of what you offer and try again.");
    }
    if (i === 13) {
      await db.from("projects").update({ provider_status: "creating" }).eq("id", p.id);
      throw new Error("Your sending workspace is still being set up. Press launch again in a minute; nothing will be duplicated.");
    }
    await wait(10_000);
  }

  if (!p.provider_ready_at) {
    const { data: ours } = await db.from("campaigns").select("provider_campaign_id").eq("project_id", p.id).not("provider_campaign_id", "is", null);
    const errors = await configureProviderProject(pid, {
      ownerEmail, ownerId: p.owner_id, senderName: p.sender_name, keepCampaignIds: (ours ?? []).map((r) => String(r.provider_campaign_id)),
    });
    if (errors.length) await alertOps("Sending setup step failed (will retry on next launch)", { project: p.id, provider_project: pid, errors: errors.join(" | ") });
    await db.from("projects").update({
      provider_status: "ready", provider_error: errors.length ? errors.join(" | ").slice(0, 1000) : null,
      // Only a clean setup is final; anything that failed is tried again on the next launch.
      provider_ready_at: errors.length ? null : new Date().toISOString(),
    }).eq("id", p.id);
  }
  return pid;
}
