import Anthropic from "@anthropic-ai/sdk";
import type { Reply } from "@/lib/types";

const client = new Anthropic();

export async function POST(req: Request) {
  const { reply, profile = "" } = (await req.json()) as { reply: Reply; profile?: string };
  if (!reply?.body) return Response.json({ error: "Missing reply." }, { status: 400 });
  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system:
        "You draft email replies for a FreshLien user answering a response to their outreach. Write only the email body: warm, brief (under 90 words), answer what they asked, propose one concrete next step. Use [brackets] for facts you don't know. No subject line, no signature placeholder beyond the user's first name if known." +
        (profile ? `\n\nAbout the user's company:\n${profile.slice(0, 1500)}` : ""),
      messages: [{
        role: "user",
        content: `Campaign: ${reply.campaignName}\nFrom: ${reply.name}${reply.title ? `, ${reply.title}` : ""}${reply.company ? ` at ${reply.company}` : ""}\n\nTheir message:\n${reply.body}`,
      }],
    });
    if (res.stop_reason === "refusal") return Response.json({ error: "Couldn't draft this one." }, { status: 422 });
    const text = res.content.filter((b) => b.type === "text").map((b) => (b as Anthropic.Beta.BetaTextBlock).text).join("\n").trim();
    return Response.json({ draft: text });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
