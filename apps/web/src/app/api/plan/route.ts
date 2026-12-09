import { PLAYBOOKS, planCampaign, type Playbook } from "@/lib/planner";
import { currentUser } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/config";

export const maxDuration = 60;

/** Website or sentence + goal → a campaign plan with real matches. Nothing is created or sent. */
export async function POST(req: Request) {
  if (hasSupabase) {
    const { user } = await currentUser();
    if (!user) return Response.json({ error: "Sign in to continue." }, { status: 401 });
  }
  const b = (await req.json().catch(() => ({}))) as { playbook?: string; website?: string; description?: string; market?: string; stage?: string };
  const playbook = (Object.keys(PLAYBOOKS) as Playbook[]).includes(b.playbook as Playbook) ? (b.playbook as Playbook) : "customers";
  const website = (b.website ?? "").trim().slice(0, 300);
  const description = (b.description ?? "").trim().slice(0, 1200);
  if (!website && description.length < 12) return Response.json({ error: "Add your website, or describe what you offer in a sentence." }, { status: 400 });
  try {
    return Response.json(await planCampaign({ playbook, website, description, market: (b.market ?? "").slice(0, 40), stage: (b.stage ?? "").slice(0, 60) }));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
