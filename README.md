# FreshLien — outreach on autopilot

An AI agent that reaches the people you need: investors for a raise, buyers for a deal, customers, partners. You describe the goal in a sentence; the agent researches, finds the right people, writes the campaign and shows you a plan. Nothing sends until you click **Approve & launch**. Replies come back to one inbox, with drafted answers.

## What's in the repo

| Path | What |
|---|---|
| `apps/web/src/app/(marketing)` | Website: home, solutions (fundraising, real estate, sales, agencies), pricing, legal drafts |
| `apps/web/src/app/app` | Workspace: Agent, Welcome, Campaigns (+ canvas per campaign), Inbox, Hot leads, Analytics, PDF report, Integrations, Billing, Settings |
| `apps/web/src/app/mcp` | MCP server (read + search only), bearer `FRESHLIEN_MCP_TOKEN` |
| `apps/web/src/lib/plans.ts` | Plans, limits and the free/locked split — one source of truth |
| `apps/web/src/lib/agent.ts` | The agent: Claude Opus 5.5 with web search + tools (search people, propose campaign, list campaigns, read inbox) |
| `apps/web/src/lib/explee.ts` | Sending-provider client (Explee Auto-GTM API) |
| `apps/web/src/lib/data.ts` | Data layer — real provider data when connected, labelled demo data otherwise |
| `apps/desktop` | Electron app: opens the workspace, notifies on new hot leads |
| `supabase/migrations` | Database schema with row-level security (not wired yet) |

## Run locally

```bash
npm install
cp .env.example apps/web/.env.local   # add ANTHROPIC_API_KEY (agent) and EXPLEE_API_KEY (real data/sending)
npm run dev                            # http://localhost:3000
npm run desktop                        # desktop app, while web is running
```

Without `EXPLEE_API_KEY` the workspace runs in **demo mode**: sample data, clearly labelled, and nothing is ever sent.

## Deploy

1. Push to GitHub.
2. Vercel → New Project → import the repo → Root Directory `apps/web` → add env vars.
3. Supabase → SQL editor → run `supabase/migrations/001_init.sql` (once accounts are wired).

## Plans and the free tier

- **Free:** the agent finds up to 100 people and shows them all. It emails the best **5** for real; the rest are shown as *locked* with an Unlock button. Nothing pretends to send more than it does.
- **Pro $129 / Scale $399:** volume dial up to 2,000 / 10,000 per campaign. Checkout is Stripe (`STRIPE_PRICE_PRO`, `STRIPE_PRICE_SCALE`).
- The server caps every campaign at 5 real emails until `FRESHLIEN_VERIFIED_BILLING=on` — set that only once Stripe webhooks verify paid plans. "Preview plan in this browser" changes the UI only.

## Design ("Signal")

Dark ink by default with a paper light mode, one signal colour (`--signal` #ff5b2e), Geist + Geist Mono + Instrument Serif italics. Tokens live in `apps/web/src/app/globals.css`. ⌘K opens the command palette everywhere in the workspace; the top bar always shows the next step.

## Safety rules (do not remove)

- The agent can never launch, send or spend. Launch is only `POST /api/campaigns` with `approved: true` from the user's click; replies send only from the inbox Send button.
- Budgets are capped server-side (max $100/day per campaign).
- Customers never see the provider's name — "our sending provider".

## Not done yet

- Accounts (Supabase magic link) and saving campaigns per user — the workspace lives in the browser for now.
- Stripe webhook that flips plans server-side (then turn on `FRESHLIEN_VERIFIED_BILLING`).
- The `max_contacts` field sent to the provider is a guess — confirm it.
- Request bodies for the sending provider are best guesses — confirm against `https://api.explee.com/public/api/docs`.
