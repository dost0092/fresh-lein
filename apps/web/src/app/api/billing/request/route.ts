import { requestLabel, type PlanRequest } from "@/lib/admin";
import { alertAdmin } from "@/lib/notify";
import { currentUser, supabaseAdmin } from "@/lib/supabase/server";

// "Request this plan": while card checkout is off, the client's choice goes to the admin dashboard.
// It lives in the account's app_metadata, which only the server can write.

export async function GET() {
  const { user } = await currentUser();
  const db = supabaseAdmin();
  if (!user || !db) return Response.json({ request: null });
  const { data } = await db.auth.admin.getUserById(user.id);
  return Response.json({ request: data?.user?.app_metadata?.request ?? null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const { user } = await currentUser();
  if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  const db = supabaseAdmin();
  if (!db) return Response.json({ error: "Accounts aren't connected on this server." }, { status: 503 });
  const { kind, item } = (await req.json().catch(() => ({}))) as { kind?: unknown; item?: unknown };
  const label = requestLabel(kind, item);
  if (!label) return Response.json({ error: "Pick a plan or an email pack." }, { status: 400 });
  const { data } = await db.auth.admin.getUserById(user.id);
  const last = data?.user?.app_metadata?.request as PlanRequest | undefined;
  const request: PlanRequest = { kind: kind as PlanRequest["kind"], item: String(item), at: new Date().toISOString() };
  if (last?.kind === request.kind && last.item === request.item) return Response.json({ request: last });
  const { error } = await db.auth.admin.updateUserById(user.id, { app_metadata: { request } });
  if (error) return Response.json({ error: "Couldn't send your request. Try again." }, { status: 500 });
  // One email a minute at most, however often someone changes their mind.
  if (!last || Date.now() - Date.parse(last.at) > 60_000) await alertAdmin("Plan request", { Client: user.email ?? "", Wants: label });
  return Response.json({ request });
}
