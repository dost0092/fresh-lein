import { currentUser, supabaseAdmin } from "@/lib/supabase/server";
import { listIntegrations, notifyReply, validUrl, type IntegrationKind } from "@/lib/notify";

const KINDS: IntegrationKind[] = ["slack", "webhook", "booking"];

async function me() {
  const { user } = await currentUser();
  const db = supabaseAdmin();
  return user && db ? { user, db } : null;
}

export async function GET() {
  const m = await me();
  if (!m) return Response.json({ data: [], connected: false });
  return Response.json({ data: await listIntegrations(m.user.id), connected: true });
}

/** Connect or update: { kind, url }. Optional { test: true } sends a sample alert after saving. */
export async function PUT(req: Request) {
  const m = await me();
  if (!m) return Response.json({ error: "Sign in to connect integrations." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { kind?: IntegrationKind; url?: string; test?: boolean };
  if (!b.kind || !KINDS.includes(b.kind)) return Response.json({ error: "Unknown integration." }, { status: 400 });
  const url = validUrl(b.kind, b.url ?? "");
  if (!url) {
    return Response.json({ error: b.kind === "slack" ? "Paste a Slack incoming-webhook URL (https://hooks.slack.com/…)." : "Paste a full https:// link." }, { status: 400 });
  }
  const { error } = await m.db.from("integrations").upsert({ owner_id: m.user.id, kind: b.kind, config: { url }, enabled: true, last_error: null }, { onConflict: "owner_id,kind" });
  if (error) return Response.json({ error: "Couldn't save. Has migration 004 been run?" }, { status: 500 });
  if (b.test && b.kind !== "booking") {
    await notifyReply({ ownerId: m.user.id, campaignId: "test", personId: "test", hot: true, intent: "interested", name: "Test lead", title: "Partner", company: "Example Capital", text: "This is a test alert from FreshLien. Real replies look like this." }, { test: true, only: b.kind });
  }
  return Response.json({ data: await listIntegrations(m.user.id) });
}

export async function DELETE(req: Request) {
  const m = await me();
  if (!m) return Response.json({ error: "Sign in first." }, { status: 401 });
  const kind = new URL(req.url).searchParams.get("kind") as IntegrationKind | null;
  if (!kind || !KINDS.includes(kind)) return Response.json({ error: "Unknown integration." }, { status: 400 });
  const { error } = await m.db.from("integrations").delete().eq("owner_id", m.user.id).eq("kind", kind);
  if (error) return Response.json({ error: "Couldn’t disconnect the integration. Try again." }, { status: 500 });
  return Response.json({ data: await listIntegrations(m.user.id) });
}
