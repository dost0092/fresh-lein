import { bookingLink } from "@/lib/notify";
import { currentUser } from "@/lib/supabase/server";
import { humanize } from "@/lib/writing";
import type { Reply } from "@/lib/types";

// Reply drafts: short, ready to send as they are, matched to what the person said.
// No placeholders to fill in; the user reads it, edits if they like, and sends.

const first = (name: string) => name.split(/\s+/)[0] || "there";

/** The next two weekdays, as words a person would write: "Tuesday or Wednesday". */
function nextDays(): string {
  const days: string[] = [];
  const d = new Date();
  while (days.length < 2) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(d.toLocaleDateString("en-US", { weekday: "long" }));
  }
  return `${days[0]} or ${days[1]}`;
}

function draftFor(r: Reply, sender: string, offer: string, cal: string): string {
  const hi = `Hi ${first(r.name)},`;
  const sign = sender ? `\n\n${sender}` : "";
  const body = r.body.toLowerCase();
  const wantsDeck = /deck|pitch|materials|one.?pager|brochure|floor ?plan|details/.test(body);
  const asked = /\?/.test(r.body);
  // With a booking link connected, offer it instead of naming days.
  const when = (q: string) => (cal ? `If it's easier, pick a time here: ${cal}` : q);
  switch (r.sentiment) {
    case "interested":
      return wantsDeck
        ? `${hi}\n\nThanks for coming back to me. I'll send it over today.\n\n${when(`If it's easier to walk through it together, would ${nextDays()} work for 20 minutes?`)}${sign}`
        : `${hi}\n\nThanks, glad it's of interest. ${cal ? `Would a 20-minute call work? Pick any time that suits you here: ${cal}` : `Would ${nextDays()} work for a 20-minute call? Send me a time that suits you and I'll send an invite.`}${sign}`;
    case "question":
      return `${hi}\n\nGood question. ${offer ? `In short: ${offer.replace(/\.$/, "")}.` : "Happy to explain."}\n\nIt's probably quicker on a short call. ${when(`Would ${nextDays()} work?`)}${sign}`;
    case "not_now":
      return `${hi}\n\nUnderstood, thanks for letting me know. Mind if I check back in a few months?${sign}`;
    case "unsubscribe":
      return `${hi}\n\nDone, you won't hear from me again. Thanks for replying.${sign}`;
    default:
      return asked
        ? `${hi}\n\nThanks for the reply. ${offer ? `${offer.replace(/\.$/, "")}.` : ""}\n\nWould a short call help? ${nextDays()} both work for me.${sign}`
        : `${hi}\n\nThanks for getting back to me. Would a 20-minute call next week be useful? ${nextDays()} both work.${sign}`;
  }
}

export async function POST(req: Request) {
  const { reply, profile = "" } = (await req.json()) as { reply: Reply; profile?: string };
  if (!reply?.body) return Response.json({ error: "Missing reply." }, { status: 400 });
  const sender = /^Name:\s*(.+)$/m.exec(profile)?.[1]?.trim().split(/\s+/)[0] ?? "";
  const offer = (/^What they offer:\s*(.+)$/m.exec(profile)?.[1]?.trim() ?? "").split(/(?<=\.)\s/)[0].slice(0, 160);
  const { user } = await currentUser().catch(() => ({ user: null }));
  const cal = user ? await bookingLink(user.id).catch(() => "") : "";
  return Response.json({ draft: humanize(draftFor(reply, sender, offer, cal)) });
}
