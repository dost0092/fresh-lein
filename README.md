# FreshLien — outreach on autopilot

An AI agent that reaches the people you need: investors for a raise, buyers for a deal, customers, partners. You describe the goal in a sentence; the agent researches, finds the right people, writes the campaign and shows you a plan. Nothing sends until you click **Approve & launch**. Replies come back to one inbox, with drafted answers.

## What's in the repo

| Path | What |
|---|---|
| `apps/web/src/app/(marketing)` | Website: home, solutions (fundraising, real estate, sales, agencies), pricing, legal drafts |
| `apps/web/src/app/app` | Workspace: Canvas (drop & go + deal canvas), Inbox, Campaigns, Deal Room, Pitch lab, Agent, Hot leads, PDF report, Integrations, Billing, Settings |
| `apps/web/src/app/room/[token]` | Public Deal Room page: signed, read-only numbers from Stripe / GitHub |
| `apps/web/src/components/canvas` | Deal canvas (React Flow), dossier sheet with source-vs-draft view, hold-to-stamp, receipts |
| `apps/web/src/lib/intake.ts` · `dossier.ts` · `room.ts` · `verify.ts` | Deck/URL reading, per-person source + 50-word draft, Deal Room signing, MX checks |
| `apps/web/src/app/mcp` | MCP server (read + search only), bearer `FRESHLIEN_MCP_TOKEN` |
| `apps/web/src/lib/plans.ts` | Plans, limits and the free/locked split — one source of truth |
| `apps/web/src/lib/expleeAgent.ts` | The agent: reads the brief into search filters, finds people in any market, proposes the campaign |
| `apps/web/src/lib/markets.ts` | Every country, region and industry the agent can target, most important first |
| `apps/web/src/lib/explee.ts` | Sending-provider client (Explee Auto-GTM API) |
| `apps/web/src/lib/data.ts` | Data layer — real provider data when connected, labelled demo data otherwise |
| `apps/desktop` | Electron app: opens the workspace, notifies on new hot leads |
| `supabase/migrations` | Database schema with row-level security (not wired yet) |

## Run locally

```bash
npm install
cp .env.example apps/web/.env.local   # add EXPLEE_API_KEY: the one key that runs everything
npm run dev                            # http://localhost:3000
npm run desktop                        # desktop app, while web is running
```

Without `EXPLEE_API_KEY` the workspace runs in **demo mode**: sample data, clearly labelled, and nothing is ever sent.

## Deploy

1. Push to GitHub.
2. Vercel → New Project → import the repo → Root Directory `apps/web` → add env vars.
3. Supabase → SQL editor → run `supabase/migrations/001_init.sql` (safe to run again).
4. Supabase → Authentication → URL Configuration: set the Site URL to your domain and add `https://<your-domain>/auth/callback` to Redirect URLs.
5. Vercel env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `FRESHLIEN_ADMIN_EMAILS`, `EXPLEE_API_KEY`.
6. In the app: Sending → **Connect live events**, so replies and hot leads are saved the moment they arrive.

## Plans and the free tier

- **Free:** the agent finds up to 100 people and shows them all. It emails the best **5** for real; the rest are shown as *locked* with an Unlock button. Nothing pretends to send more than it does.
- **Pro $129 / Scale $399:** volume dial up to 2,000 / 10,000 per campaign. Checkout is Stripe (`STRIPE_PRICE_PRO`, `STRIPE_PRICE_SCALE`).
- The server caps every campaign at 5 real emails until `FRESHLIEN_VERIFIED_BILLING=on` — set that only once Stripe webhooks verify paid plans. "Preview plan in this browser" changes the UI only.

## How it works

1. **Drop & go.** `/app` is one dropzone: a deck PDF (≤ 4 MB) or a URL. The agent reads it and configures the search — no setup wizard.
2. **Deal canvas.** Asset → live radar → one card per person (React Flow). Click a card for the dossier: a recent public quote by that person pinned next to a ≤ 50-word draft that cites it. Words the draft borrows from the source are underlined.
3. **Stamp.** Hold the button (or ⌘/Ctrl + Enter) to approve and dispatch the batch. Each sent email gets a receipt: approval, recipient MX lookup, citation, Deal Room link, hand-off, bounce status.
4. **Deal Room.** `/app/room` reads Stripe (restricted key, Invoices: Read) and/or a public GitHub repo once, signs the numbers with `FRESHLIEN_ROOM_SECRET`, and returns a public `/room/<token>` link. Editing the link breaks the seal. Keys are never stored. Founder claims are shown separately as "not verified". `/room/demo` is a labelled sample.
5. **Pitch lab.** Reply rate by angle × segment and slide-by-slide drop-off, with a computed "fix this first" verdict. **Sample data for now** — see below.

## Design ("Ledger")

Swiss / architectural: matte obsidian `#0D0E11` or off-white `#FAFAFA`, 1px hairlines, dot-grid canvas, Geist + Geist Mono for numbers and timestamps. No gradients, glows, serif italics or sparkle icons. Colour only reports state: **emerald** verified / dispatched, **amber** needs approval, **crimson** bounced / failed. Tokens live in `apps/web/src/app/globals.css`. No sidebar — one command bar; ⌘K everywhere.

## Safety rules (do not remove)

- The agent can never launch, send or spend. Launch is only `POST /api/campaigns` with `approved: true` from the user's click; replies send only from the inbox Send button.
- Budgets are capped server-side (max $100/day per campaign).
- Customers never see the provider's name — "our sending provider".

## Not done yet

- Pitch lab is sample data until (a) decks are hosted with per-slide view tracking (needs accounts + storage) and (b) the sending provider reports replies per angle.
- Deal Rooms are snapshots, re-verified by the founder; a live room needs stored, encrypted source credentials (accounts first). GA4 / Plausible are not connected yet.
- The `contacts` / `context_links` fields that pass approved per-person drafts and the room link to the sending provider are best guesses — confirm them.

- Accounts (Supabase magic link) and saving campaigns per user — the workspace lives in the browser for now.
- Stripe webhook that flips plans server-side (then turn on `FRESHLIEN_VERIFIED_BILLING`).
- The `max_contacts` field sent to the provider is a guess — confirm it.
- Request bodies for the sending provider are best guesses — confirm against `https://api.explee.com/public/api/docs`.
