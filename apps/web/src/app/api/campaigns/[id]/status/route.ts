import { denied, owner, owns } from "@/lib/account";
import { explee, hasExplee } from "@/lib/explee";

// Is this campaign sending right now, and if not, why: one plain sentence, in our words.
// The provider's own message names its app and its billing, so it is never passed through.

const ON_US = new Set(["monthly_cap_reached", "zero_budget", "no_payment_method", "balance_empty", "payment_failed", "blocked_by_moderation"]);

const COPY: Record<string, (t: { sent: number; queued: number }) => { tone: "ok" | "wait" | "stop"; text: string }> = {
  sending: (t) => ({ tone: "ok", text: `Sending today: ${t.sent} out so far${t.queued ? `, ${t.queued} more queued` : ""}.` }),
  scheduled: (t) => ({ tone: "ok", text: t.queued ? `${t.queued} emails are queued to go out today.` : "Today's emails are queued." }),
  preparing: () => ({ tone: "wait", text: "Preparing the next people to write to." }),
  searching: () => ({ tone: "wait", text: "Finding the right people. This usually takes a few hours." }),
  awaiting_review: () => ({ tone: "wait", text: "People found. Approve the list and the first emails go out." }),
  daily_budget_reached: () => ({ tone: "ok", text: "Today's emails are out. The next ones go tomorrow." }),
  not_started: () => ({ tone: "wait", text: "Starting up. The search begins within a few minutes." }),
  paused: () => ({ tone: "stop", text: "Paused. Nothing goes out until you resume." }),
  no_matches: () => ({ tone: "stop", text: "Nobody matched yet. A wider market or audience will find more people." }),
  leads_exhausted: () => ({ tone: "ok", text: "Everyone found has been written to. Replies keep arriving in your inbox." }),
  launch_failed: () => ({ tone: "stop", text: "This launch didn't go through. We've been told and will sort it out." }),
  archived: () => ({ tone: "stop", text: "Archived. Replies still reach your inbox." }),
  idle: () => ({ tone: "wait", text: "Nothing going out right now." }),
};

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await owner();
  if (o === "signed-out") return denied(o);
  if (!owns(o, id)) return denied("not-yours");
  if (!hasExplee()) return Response.json({ data: null });
  const st = await explee.campaignStatus(id).catch(() => null);
  if (!st) return Response.json({ data: null });
  const t = { sent: Number(st.today?.emails_sent ?? 0), queued: Number(st.today?.emails_queued ?? 0) };
  if (ON_US.has(st.state)) {
    // Our sending account, not the customer's problem to fix: tell them so, and tell us.
    console.error("[sending on hold]", id, st.state);
    return Response.json({ data: { state: st.state, tone: "wait", text: "Sending is briefly on hold on our side. We've been alerted and it resumes on its own.", sendingNow: false, today: t } });
  }
  const copy = (COPY[st.state] ?? (() => ({ tone: "wait" as const, text: "Updating…" })))(t);
  return Response.json({ data: { state: st.state, ...copy, sendingNow: st.sending_now, today: t, resumesOn: st.schedule_resumes_on ?? null } });
}
