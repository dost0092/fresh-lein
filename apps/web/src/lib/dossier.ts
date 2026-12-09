import "server-only";

import { humanize } from "./writing";

import type Anthropic from "@anthropic-ai/sdk";
import { hasClaude, runStructured, webSearch } from "./claude";
import type { Dossier, Goal, Person, SourceSignal } from "./types";

// One dossier per human: a real, recent public statement + a 50-word draft that cites it.
// The UI pins the source next to the draft, so the user can check the claim in half a second.

const SYSTEM = `You prepare one cold email for one person.

1. Use web_search to find ONE recent public statement by this exact person (not their firm's marketing): a post, podcast or talk quote, interview, or article they wrote. Prefer the last 6 months.
2. Copy the quote VERBATIM from the page you found — at most 40 words. Record where it came from, its URL and date (YYYY-MM-DD if shown, else "").
3. If you cannot find a statement you are confident is by this person, set found=false and leave quote, url and date empty. Never paraphrase into a quote, never guess.
4. Write the email: at most 50 words in the body, plain and specific. If found=true, refer to what they said naturally (no flattery). One clear ask. No hype, no invented numbers — only facts from the sender's brief.
5. If a Deal Room link is given, end the body with: "Verified numbers: <link>" (this line doesn't count toward the 50 words).
6. whyFit: one sentence on why this person fits the sender's goal.
Then call submit_dossier.`;

const SUBMIT: Anthropic.Beta.BetaTool = {
  name: "submit_dossier",
  description: "Submit the source you found and the email draft.",
  strict: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["signal", "whyFit", "draft"],
    properties: {
      signal: {
        type: "object",
        additionalProperties: false,
        required: ["found", "kind", "quote", "source", "url", "date"],
        properties: {
          found: { type: "boolean" },
          kind: { type: "string", enum: ["post", "podcast", "talk", "article", "interview", "filing", "other"] },
          quote: { type: "string" },
          source: { type: "string", description: "Publication, show or platform name" },
          url: { type: "string" },
          date: { type: "string" },
        },
      },
      whyFit: { type: "string" },
      draft: {
        type: "object",
        additionalProperties: false,
        required: ["subject", "body"],
        properties: { subject: { type: "string" }, body: { type: "string" } },
      },
    },
  },
};

export type DossierInput = {
  person: Person;
  company: string;
  oneLiner: string;
  goal: Goal;
  claims: string[];
  dealRoomUrl?: string;
};

export async function buildDossier(i: DossierInput): Promise<Dossier> {
  if (!hasClaude()) return demoDossier(i);

  const who = [i.person.name, i.person.title, i.person.company, i.person.location].filter(Boolean).join(", ");
  const out = await runStructured<{ signal: SourceSignal; whyFit: string; draft: { subject: string; body: string } }>({
    system: SYSTEM,
    content: [{
      type: "text",
      text: [
        `Person: ${who}${i.person.linkedin ? ` (${i.person.linkedin})` : ""}`,
        `Sender: ${i.company} — ${i.oneLiner}`,
        `Sender wants to reach: ${i.goal}`,
        i.claims.length ? `Facts the sender stated (use only these): ${i.claims.join("; ")}` : "The sender stated no traction numbers.",
        i.dealRoomUrl ? `Deal Room link: ${i.dealRoomUrl}` : "No Deal Room link.",
      ].join("\n"),
    }],
    submit: SUBMIT,
    serverTools: [webSearch(3)],
    effort: "low",
  });

  const signal: SourceSignal = out.signal.found && out.signal.quote.trim()
    ? { ...out.signal, url: out.signal.url || undefined, date: out.signal.date || undefined }
    : { found: false, kind: "other", quote: "", source: "" };
  return { signal, whyFit: out.whyFit, draft: out.draft, demo: false, createdAt: new Date().toISOString() };
}

/** Without a research model: no quote is invented. The draft is built from the person's role, in the house style. */
function demoDossier(i: DossierInput): Dossier {
  const first = i.person.name.split(" ")[0];
  const firm = i.person.company ?? "your firm";
  const what = i.oneLiner.replace(/\.$/, "");
  const ask = i.goal === "investors" ? "Would you like to see the deck?" : i.goal === "buyers" ? "Should I send the floor plans?" : "Is this something you deal with?";
  return {
    signal: { found: false, kind: "other", quote: "", source: "" },
    whyFit: `${i.person.title ?? "Decision maker"} at ${firm}.`,
    draft: {
      subject: `${i.company.toLowerCase()} and ${firm.toLowerCase()}`.slice(0, 60),
      body: humanize(`Hi ${first},\n\n${i.company}${what ? ` ${/^(is|helps|builds|makes)\b/i.test(what) ? what : `does this: ${what}`}` : ""}. Given your work at ${firm}, I thought it might be relevant.\n\n${ask}`),
    },
    demo: false,
    createdAt: new Date().toISOString(),
  };
}
