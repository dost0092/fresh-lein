# FreshLien: read this first

For any AI model or person changing this repo. Read this page, then [apps/web/DESIGN.md](apps/web/DESIGN.md) before you touch anything a user sees.

## What it is
One product for three jobs: **finding customers, raising from investors, and selling commercial property.** You give FreshLien a website. It finds people who fit, writes each one an email, and follows up. Nothing sends until the user approves. Replies come back to one inbox. Lead with all three jobs, never customers alone. More in [PRODUCT.md](apps/web/PRODUCT.md).

## The design in ten lines
1. Ink (near-black) on white. FreshLien blue `#254db5` is the only second colour.
2. Yellow means one thing: waiting for the user's approval. Never use it as decoration.
3. One typeface, Mona Sans. Headlines are very large, wide and tight.
4. Main buttons are ink. Buttons that approve, launch or send are yellow.
5. Every button, field and dropdown is 32, 40 or 48px tall with an 8px radius.
6. The only dropdown is `components/ui/Select`. The only icons come from `<Icon>`.
7. Use real photographs of people and buildings, never illustrations, 3D shapes or stock gradients.
8. Show the product's real output, an email and its reply, instead of describing it.
9. Use lists with rows, not grids of equal cards. Never put a card inside a card.
10. Use colour tokens, never hex values, so light and dark both work.

## Never do these
- Purple gradients, glowing blobs, glass effects, fake browser windows, emoji as icons.
- Small uppercase labels above headings, a serif font, numbers that count up.
- A centred headline over a product screenshot. The owner has rejected this layout.
- Bring back the map of coloured tiles, the blue frame, or the sky with paper planes. The owner rejected all three.
- Invent customers, testimonials, logos, numbers or partners. Label made-up content "Example" or "Sample data".

## Safety rules (do not remove)
- The agent cannot launch, send or spend. Launch is only `POST /api/campaigns` with `approved: true` from the user's click. Replies send only from the inbox Send button.
- Spending is limited by the account's paid email balance, enforced on the server.
- Customers never see the sending provider's name. Write "our sending provider".

## Where things are
| Path | What |
|---|---|
| `apps/web/src/app/(marketing)` | Public site. The home page is `page.tsx`. |
| `apps/web/src/components/marketing/landing` | Home page sections, including `Hero` and `HeroStage` |
| `apps/web/src/app/app` | The signed-in app |
| `apps/web/src/components/app` | App parts: `Shell`, `Sidebar`, `Topbar`, `Sheet` |
| `apps/web/src/components/ui` | Shared parts: `Select`, `kit`, `Identity`, `charts` |
| `apps/web/src/app/globals.css` | Design tokens for everything |
| `apps/web/src/app/console.css` | Extra sizes for the app |

## Before you finish
```bash
npm install
npm run dev                        # http://localhost:3000
cd apps/web && npx tsc --noEmit    # types
npm run build                      # from the repo root; stop the dev server first
```
Look at the result at 390, 768, 1024 and 1440px wide, in light and dark. Work on a branch and open a pull request. If you change a design rule, change `DESIGN.md` in the same pull request.
