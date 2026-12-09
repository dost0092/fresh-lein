import { isOperator, owner } from "@/lib/account";
import { runSkill } from "@/lib/agentSkills";
import { hasExplee } from "@/lib/explee";
import { runExpleeAgent } from "@/lib/expleeAgent";
import type { Scope } from "@/lib/markets";
import type { AgentEvent } from "@/lib/types";

export const maxDuration = 120;

type Msg = { role: string; content: unknown };
type Body = { messages: Msg[]; profile?: string; scope?: Scope };

export async function POST(req: Request) {
  const { messages, profile = "", scope = {} } = (await req.json()) as Body;
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "No message." }, { status: 400 });
  }
  const o = await owner();
  if (o === "signed-out") return Response.json({ error: "Sign in to use the agent." }, { status: 401 });
  const operator = await isOperator();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      // The visitor can stop the run; writes after that are dropped instead of throwing.
      const emit = (e: AgentEvent) => { try { controller.enqueue(encoder.encode(JSON.stringify(e) + "\n")); } catch { /* stream closed */ } };
      try {
        const live = hasExplee();
        const last = [...messages].reverse().find((m) => m.role === "user");
        const text = typeof last?.content === "string" ? last.content.trim() : "";

        // A specific job (find an email, report, pause, block, balance, companies) runs its
        // tool directly; anything else is a new campaign to plan.
        const answer = await runSkill(text, { live, owner: o, operator, scope, emit });
        let history: unknown[];
        if (answer !== null) {
          emit({ type: "text", text: answer });
          history = [...messages, { role: "assistant", content: answer }];
        } else {
          // Live: the sending provider reads the brief, searches and plans. Not connected yet:
          // the same steps on sample data, clearly labelled as a preview.
          if (!live) throw new Error("Sending isn't connected on the server yet, so the agent can't search. Add EXPLEE_API_KEY.");
          history = await runExpleeAgent(messages, profile, scope, emit);
        }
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
