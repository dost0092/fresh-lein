import "server-only";

import Anthropic from "@anthropic-ai/sdk";

export const client = new Anthropic();
export const MODEL = "claude-opus-5-5";

export function hasClaude() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export const webSearch = (maxUses: number): Anthropic.Beta.BetaToolUnion => ({ type: "web_search_20260209", name: "web_search", max_uses: maxUses });
export const webFetch = (maxUses: number): Anthropic.Beta.BetaToolUnion => ({ type: "web_fetch_20260209", name: "web_fetch", max_uses: maxUses });

type StructuredOptions = {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[];
  /** The model hands its final answer to this strict tool; its input is the result. */
  submit: Anthropic.Beta.BetaTool;
  serverTools?: Anthropic.Beta.BetaToolUnion[];
  effort?: "low" | "medium" | "high";
  maxSteps?: number;
};

/**
 * One research-then-answer task. The model may use server tools (web search / fetch),
 * then must call `submit` — strict schema, so the input is guaranteed to validate.
 */
export async function runStructured<T>(o: StructuredOptions): Promise<T> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: "user", content: o.content }];
  const maxSteps = o.maxSteps ?? 6;

  for (let step = 0; step < maxSteps; step++) {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: o.effort ?? "medium" },
      system: o.system,
      tools: [...(o.serverTools ?? []), o.submit],
      messages,
    });

    if (res.stop_reason === "refusal") throw new Error("The agent can't help with that input.");
    const call = res.content.find((b) => b.type === "tool_use" && b.name === o.submit.name);
    if (call && call.type === "tool_use") return call.input as T;

    messages.push({ role: "assistant", content: res.content });
    if (res.stop_reason === "pause_turn") continue; // server tools still working
    messages.push({ role: "user", content: [{ type: "text", text: `Call ${o.submit.name} now with your result.` }] });
  }
  throw new Error("The agent didn't finish. Try again.");
}

/** Maps SDK errors to messages a user can act on. */
export function friendlyError(e: unknown): string {
  if (e instanceof Anthropic.RateLimitError) return "The agent is busy right now. Try again in a moment.";
  if (e instanceof Anthropic.AuthenticationError) return "The agent's API key is invalid.";
  if (e instanceof Anthropic.APIConnectionError) return "Couldn't reach the agent. Check the connection and try again.";
  return (e as Error).message || "Something went wrong.";
}
