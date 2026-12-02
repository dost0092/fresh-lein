import Anthropic from "@anthropic-ai/sdk";
import { runAgent } from "@/lib/agent";
import { runPreviewAgent } from "@/lib/previewAgent";
import type { AgentEvent } from "@/lib/types";

export const maxDuration = 300;

type Body = { messages: Anthropic.Beta.BetaMessageParam[]; profile?: string };

export async function POST(req: Request) {
  const { messages, profile = "" } = (await req.json()) as Body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "No message." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // The visitor can stop the run; writes after that are dropped instead of throwing.
      const emit = (e: AgentEvent) => { try { controller.enqueue(encoder.encode(JSON.stringify(e) + "\n")); } catch { /* stream closed */ } };
      try {
        // No key yet: run the same steps on sample data instead of showing an error.
        if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
          emit({ type: "done", messages: await runPreviewAgent(messages as { role: string; content: unknown }[], emit) });
          return;
        }
        const history = await runAgent([...messages], profile, emit);
        emit({ type: "done", messages: history });
      } catch (e) {
        let message = (e as Error).message;
        if (e instanceof Anthropic.RateLimitError) message = "The agent is busy right now. Try again in a moment.";
        else if (e instanceof Anthropic.AuthenticationError) message = "The agent's API key is invalid.";
        emit({ type: "error", message });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
