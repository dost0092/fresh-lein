import { createHmac, timingSafeEqual } from "node:crypto";
import { notifyReply } from "@/lib/notify";
import { supabaseAdmin } from "@/lib/supabase/server";

// Live events from the sending provider: every reply, leads turning hot, GDPR erasures and
// booked calls. Each request is signed (X-Explee-Signature: t=<unix>,v1=<hex>, an HMAC-SHA256
// of "<t>.<raw body>"), checked against the secret saved when the webhook was registered.

type Lead = { person_id?: string; campaign_id?: number | string; name?: string; email?: string; job_title?: string; company_name?: string; country?: string; linkedin_url?: string; why_hot?: string };
type Event = { event: string; delivery_id?: string; project_id?: number; test?: boolean; lead?: Lead; reply?: { text?: string; received_at?: string; is_hot?: boolean; intent?: string } };

function verify(raw: string, header: string | null, secrets: string[]) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.trim().split("=") as [string, string]));
  const t = Number(parts.t);
  if (!parts.v1 || !Number.isFinite(t) || Math.abs(Date.now() / 1000 - t) > 600) return false;
  const got = Buffer.from(parts.v1, "hex");
  return secrets.some((s) => {
    const want = createHmac("sha256", s).update(`${parts.t}.${raw}`).digest();
    return want.length === got.length && timingSafeEqual(want, got);
  });
}

export async function POST(req: Request) {
  const db = supabaseAdmin();
  if (!db) return Response.json({ error: "Database not connected." }, { status: 503 });
  const raw = await req.text();

  const { data: hooks } = await db.from("provider_webhooks").select("secret");
  const secrets = [process.env.EXPLEE_WEBHOOK_SECRET, ...(hooks ?? []).map((h) => h.secret as string)].filter((s): s is string => Boolean(s));
  if (!verify(raw, req.headers.get("x-explee-signature"), secrets)) return Response.json({ error: "Bad signature." }, { status: 401 });

  let e: Event;
  try { e = JSON.parse(raw) as Event; } catch { return Response.json({ error: "Bad body." }, { status: 400 }); }
  if (e.test) return Response.json({ ok: true, test: true });

  const campaignId = e.lead?.campaign_id != null ? String(e.lead.campaign_id) : null;
  const personId = e.lead?.person_id ?? null;
  const { data: c } = campaignId
    ? await db.from("campaigns").select("id, owner_id").eq("provider_campaign_id", campaignId).maybeSingle()
    : { data: null };

  // Stored once: retries carry the same delivery id.
  const { error: dup } = await db.from("lead_events").insert({
    delivery_id: e.delivery_id ?? null, event: e.event, owner_id: c?.owner_id ?? null,
    provider_campaign_id: campaignId, provider_person_id: personId, payload: e,
  });
  if (dup && /duplicate/i.test(dup.message)) return Response.json({ ok: true, duplicate: true });

  if (c && personId) {
    if (e.event === "lead.erased") {
      // The person asked to be forgotten: keep nothing that identifies them.
      await db.from("leads").delete().eq("campaign_id", c.id).eq("provider_person_id", personId);
      await db.from("lead_events").update({ payload: { event: e.event, erased: true } }).eq("provider_campaign_id", campaignId).eq("provider_person_id", personId);
    } else if (e.event === "hot_lead.received" || e.event === "reply.received") {
      const l = e.lead!;
      const hot = e.event === "hot_lead.received" || e.reply?.is_hot === true;
      await db.from("leads").upsert({
        campaign_id: c.id, owner_id: c.owner_id, provider_person_id: personId,
        name: l.name ?? null, email: l.email ?? null, title: l.job_title ?? null, company: l.company_name ?? null, country: l.country ?? null, linkedin_url: l.linkedin_url ?? null,
        status: hot ? "interested" : "replied", ...(hot ? { hot: true, why_hot: l.why_hot ?? null } : {}),
        ...(e.reply ? { last_reply: (e.reply.text ?? "").slice(0, 4000), last_reply_at: e.reply.received_at ?? new Date().toISOString() } : {}),
      }, { onConflict: "campaign_id,provider_person_id" });
      // Slack / webhook alerts. Interested replies alert once, on the hot event, not twice.
      if (e.event === "hot_lead.received" || !hot) {
        await notifyReply({
          ownerId: c.owner_id, campaignId: campaignId!, personId, hot, intent: e.reply?.intent,
          name: l.name, email: l.email, title: l.job_title, company: l.company_name, text: e.reply?.text,
        });
      }
    }
  }
  return Response.json({ ok: true });
}
