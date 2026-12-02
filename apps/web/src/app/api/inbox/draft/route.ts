import type { Reply } from "@/lib/types";

// Reply drafts. FreshLien runs on its sending provider alone, so a draft is a short,
// ready-to-edit reply matched to what the person said; [brackets] mark what to fill in.

const first = (name: string) => name.split(/\s+/)[0] || "there";

function draftFor(r: Reply, sender: string): string {
  const hi = `Hi ${first(r.name)},`;
  const sign = sender ? `\n\n${sender}` : "";
  const asked = /\?/.test(r.body);
  switch (r.sentiment) {
    case "interested":
      return `${hi}\n\nGreat to hear, thank you. Would [day] at [time] work for a 20-minute call? Here's my calendar if easier: [booking link].${sign}`;
    case "question":
      return `${hi}\n\nGood question. [Your answer in one or two lines.]\n\nHappy to walk you through it on a quick call. Does [day] work?${sign}`;
    case "not_now":
      return `${hi}\n\nUnderstood, thanks for letting me know. Mind if I check back in [month]?${sign}`;
    case "unsubscribe":
      return `${hi}\n\nDone, you won't hear from me again. Thanks for replying.${sign}`;
    default:
      return asked
        ? `${hi}\n\nThanks for the reply. [Your answer.]\n\nWould a short call help? I'm free [day].${sign}`
        : `${hi}\n\nThanks for getting back to me. Would a 20-minute call next week be useful? [day] or [day] both work.${sign}`;
  }
}

export async function POST(req: Request) {
  const { reply, profile = "" } = (await req.json()) as { reply: Reply; profile?: string };
  if (!reply?.body) return Response.json({ error: "Missing reply." }, { status: 400 });
  const sender = /^Name:\s*(.+)$/m.exec(profile)?.[1]?.trim().split(/\s+/)[0] ?? "";
  return Response.json({ draft: draftFor(reply, sender) });
}
