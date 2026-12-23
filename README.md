# FreshLien — outreach on autopilot

An AI agent that reaches the people you need: investors for a raise, buyers for a deal, customers, partners. You give it your website and the goal; it finds the right people, writes a short human email to each, and shows you the plan. Approve it once and it runs on autopilot: sends at your daily pace, follows up, and stops on its own when your emails run out. Replies come back to one inbox, with drafted answers.

## What's in the repo

| Path | What |
|---|---|
| `apps/web/src/app/(marketing)` | Website: home, solutions (fundraising, real estate, sales, agencies), pricing, legal drafts |
| `apps/web/src/app/app` | Workspace: Canvas (drop & go + deal canvas), Inbox, Campaigns, Deal Room, Pitch lab, Agent, Hot leads, PDF report, Integrations, Billing, Settings |
| `apps/web/src/app/room/[token]` | Public Deal Room page: signed, read-only numbers from Stripe / GitHub |
| `apps/web/src/components/canvas` | Deal canvas (React Flow), dossier sheet with source-vs-draft view, hold-to-stamp, receipts |
| `apps/web/src/lib/intake.ts` · `dossier.ts` · `room.ts` · `verify.ts` | Deck/URL reading, per-person source + 50-word draft, Deal Room signing, MX checks |
| `apps/web/src/app/mcp` | MCP server (read + search only), bearer `FRESHLIEN_MCP_TOKEN` |
| `apps/web/src/lib/plans.ts` | Plans, email packs, free tier — one source of truth for prices |
| `apps/web/src/lib/billing.ts` | Email credits: balance, usage sync from the provider, reply locks, auto-stop and resume |
| `apps/web/src/lib/writing.ts` | House writing rules every email follows (short, plain, no AI tells) |
| `apps/web/src/lib/planner.ts` | The autopilot planner behind `/app/new`: website → people → campaign |
| `apps/web/src/lib/expleeAgent.ts` | The agent: reads the brief into search filters, finds people in any market, proposes the campaign |
| `apps/web/src/lib/markets.ts` | Every country, region and industry the agent can target, most important first |
| `apps/web/src/lib/explee.ts` | Sending-provider client (Explee Auto-GTM API) |
| `apps/web/src/lib/data.ts` | Data layer — real provider data, scoped to the signed-in account |
| `apps/desktop` | Electron app: opens the workspace, notifies on new hot leads |
| `supabase/migrations` | Database schema, indexes and row-level security (run 001 → 003) |

## Run locally

```bash
npm install
cp .env.example apps/web/.env.local   # add EXPLEE_API_KEY: the one key that runs everything
npm run dev                            # http://localhost:3000
npm run desktop                        # desktop app, while web is running
```

Without `EXPLEE_API_KEY` the workspace shows empty states and a "not connected" notice. There is no sample data.

## Deploy

1. Push to GitHub. Vercel → New Project → import the repo → Root Directory `apps/web`.
2. Supabase (free tier is enough) → SQL editor → run `supabase/migrations/001_init.sql`, `002_subscribers.sql`, `003_platform.sql`, `004_integrations.sql`, `005_data_rooms.sql` in that order (or paste `supabase/setup.sql`, which has all five). Each is safe to run again. 005 also creates the private `rooms` storage bucket for Data Room files.
   Sign-in is Google or a 6-digit email code (no passwords). In Authentication → Email Templates, paste `supabase/templates/sign-in-code.html` into both **Magic Link** and **Confirm signup** (subject: `Your FreshLien sign-in code`). Set the Site URL to `https://freshlien.com` so the logo loads. For real volume, add your own SMTP (Authentication → SMTP); Supabase's built-in sender is limited to a few emails an hour.
3. Supabase → Authentication → Providers → **Google**: paste the OAuth client ID and secret from Google Cloud (authorised redirect URI: `https://<project>.supabase.co/auth/v1/callback`).
4. Supabase → Authentication → URL Configuration: Site URL = your domain; add `https://<your-domain>/auth/callback` (and `http://localhost:3000/auth/callback`) to Redirect URLs.
5. Stripe → Developers → Webhooks → endpoint `https://<your-domain>/api/webhooks/stripe`, events `checkout.session.completed`, `invoice.paid`, `customer.subscription.deleted`.
6. Vercel env (see `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `EXPLEE_API_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CRON_SECRET`. Admins are the two accounts hashed in `apps/web/src/lib/access.ts`.
7. `apps/web/vercel.json` runs `/api/cron/sync` once a day (the Vercel Hobby limit). Usage also syncs whenever someone opens the app.
8. In the app (as an admin): Sending → **Connect live events**, so replies are saved the moment they arrive.

## Plans, credits and the free tier

One email sent = one credit. Our cost is $0.04 an email; customers pay **$0.08**.

| | Price | Emails / month | Projects | Live campaigns |
|---|---|---|---|---|
| Free | $0 | 100 once | 1 | 1 |
| Starter | $40 | 500 | 2 | 3 |
| Growth | $160 | 2,000 | 5 | 10 |
| Scale | $400 | 5,000 | unlimited | unlimited |

- Email packs, no subscription: 500 for $40, 1,000 for $80, 5,000 for $400. Unused emails carry over.
- Free accounts read their **first 2 replies** in full (interested ones first). Later replies show what was asked, not who asked, until any payment. Locks are applied on the server.
- `credit_ledger` is append-only; a trigger keeps `profiles.email_balance` in step. Usage is billed from the provider's sent count by `bill_campaign`, which is idempotent.
- Each campaign's provider daily budget is capped by the account's remaining emails, so a day can't overspend. At zero, campaigns stop with `stop_reason = out_of_emails` and restart on their own after payment.

## Autopilot

1. `/app/new`: goal (raise, sell property, find property partners, customers, partners) → website → plan with matched people, the email timeline and the writing rules.
2. **Launch on autopilot** is the one approval. The campaign is created, budgeted and started; when the provider asks for lead review, the sync approves it for autopilot campaigns. Turn autopilot off per campaign to review leads yourself.
3. Emails follow `lib/writing.ts`: first email under 90 words, follow-ups under 60, plain lowercase subjects, no links in the first email, no em dashes, exclamation marks or stock AI phrases.

## Booking calls

`/book` (and `lib/booking.ts`): weekdays 6 pm to midnight Pakistan time (8 am to 3 pm US Eastern), weekends 11 am to 11 pm. Times show in US Eastern by default, with a picker for other US zones, London, Central Europe, Dubai and Riyadh.

## Integrations

Slack (incoming webhook), a generic JSON webhook, and a booking link (Calendly / Cal.com) connect per account on `/app/integrations`, stored in the `integrations` table. Reply alerts fire from the provider webhook; free accounts past their open replies get alerts without names. The booking link goes into every drafted reply.

## Design

AI models and new contributors: start with [AGENTS.md](AGENTS.md). Full rules are in [apps/web/DESIGN.md](apps/web/DESIGN.md). One typeface (Mona Sans), ink for main actions, FreshLien blue as the second colour, photographs of the people customers write to, and yellow only for what waits for the user's approval. Tokens live in `apps/web/src/app/globals.css`; the app's sizes are in `console.css`. The app has a grouped sidebar, a top bar with breadcrumbs, search (⌘K), a setup checklist and Help.

## Safety rules (do not remove)

- The agent can't launch, send or spend on its own. Launch is only `POST /api/campaigns` with `approved: true` from the user's click; replies send only from the inbox Send button.
- Spending is bounded by the account's paid email balance, enforced on the server.
- Customers never see the provider's name — "our sending provider".
