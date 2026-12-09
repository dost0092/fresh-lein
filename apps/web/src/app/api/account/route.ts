import { accountSummary, syncUsage } from "@/lib/billing";
import { currentUser } from "@/lib/supabase/server";

// What the signed-in account has right now: plan, emails left, projects, free replies.
// Reading it also bills new sends and applies autopilot (throttled), so the numbers are fresh.
export async function GET() {
  const { user } = await currentUser();
  if (user) await syncUsage(user.id).catch((e) => console.error("[account] sync failed", e));
  return Response.json(await accountSummary(user), { headers: { "Cache-Control": "no-store" } });
}
