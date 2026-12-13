import { syncUsage } from "@/lib/billing";
import { supabaseAdmin } from "@/lib/supabase/server";

// Scheduled: bills new sends, applies autopilot and stops campaigns that ran out of emails,
// for every account with something live. Vercel Cron calls it with CRON_SECRET.
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Unauthorized." }, { status: 401 });
  const db = supabaseAdmin();
  if (!db) return Response.json({ error: "Database not connected." }, { status: 503 });
  const [{ data }, { data: waiting }] = await Promise.all([
    db.from("campaigns").select("owner_id").in("status", ["launching", "review", "active"]).not("provider_campaign_id", "is", null),
    // Also visit accounts with a campaign waiting to resume after a top-up, so a failed restart is retried.
    db.from("campaigns").select("owner_id").eq("stop_reason", "out_of_emails").not("provider_campaign_id", "is", null),
  ]);
  const owners = [...new Set([...(data ?? []), ...(waiting ?? [])].map((r) => String(r.owner_id)))];
  let stopped = 0;
  for (const id of owners) stopped += (await syncUsage(id, true).catch(() => ({ stopped: 0 }))).stopped;
  await db.rpc("prune_events").then(() => {}, () => {});
  return Response.json({ ok: true, accounts: owners.length, stopped });
}
