import { hasExplee } from "@/lib/explee";
import { runExpleeAgent } from "@/lib/expleeAgent";
import type { Scope } from "@/lib/markets";
import { runPreviewAgent } from "@/lib/previewAgent";
import type { AgentEvent } from "@/lib/types";

export const maxDuration = 120;

type Msg = { role: string; content: unknown };
type Body = { messages: Msg[]; profile?: string; scope?: Scope };

export async function POST(req: Request) {
  const { messages, profile = "", scope = {} } = (await req.json()) as Body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "No message." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // The visitor can stop the run; writes after that are dropped instead of throwing.
      const emit = (e: AgentEvent) => { try { controller.enqueue(encoder.encode(JSON.stringify(e) + "\n")); } catch { /* stream closed */ } };
      try {
        // Live: the sending provider reads the brief, searches and plans. Not connected yet:
        // the same steps on sample data, clearly labelled as a preview.
        const history = hasExplee()
          ? await runExpleeAgent(messages, profile, scope, emit)
          : await runPreviewAgent(messages, emit, scope);
        emit({ type: "done", messages: history });
      } catch (e) {
        emit({ type: "error", message: (e as Error).message || "Something went wrong. Try again." });
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });

  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
