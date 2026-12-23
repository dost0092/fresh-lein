# FreshLien design

Direction: ink on white, FreshLien blue as the second colour, real photographs, and the working product in front. The product is the email a person reads before it goes out, so that email is always shown. Tokens live in `src/app/globals.css` (shared) and `src/app/console.css` (app sizes). This file says how to use them.

## Colour
| Token | Meaning |
|---|---|
| `--ask` | Waiting for the user: approve, launch, send, unanswered count. Never decoration. |
| `--k1` to `--k5` | Kinds of people, avatars. Text on them is always `--k-ink`. |
| `--fg` / `--bg` | Ink and ground. An ink fill is the main action. |
| `--signal` | FreshLien blue, the second colour: selected items, progress, links, focus, charts, and the second line of a headline. |
| `--blue` | The same blue for large areas with white text (hero, final section, sign-in). Same in both themes. |
| `--ok` `--warn` `--danger` | Status only, always beside a word. |

## Type
Mona Sans for everything. Headlines are wide (`font-stretch` 108 to 116%) at weight 620 to 640. Geist Mono is for code and keyboard hints. No uppercase labels, no serif, no `tabular-nums` (it slashes the zero in this face).

## Components
- `landing/Hero`: the first screen is the logo's sky. A photographed blue sky, paper planes folded from the example emails (`public/hero`), a centred headline, the website field and Book a demo. The horizon is pinned behind the product window (`--window-top`, `--horizon` in `hero.module.css`), so text always has clear sky: keep its contrast above 4.5. Approving an email in `landing/HeroStage` sends a plane off. The people are made up; keep the "Example" label. Do not bring back the map of coloured tiles; the owner rejected it.
- `landing/LogoMarquee`: moving logos. It says "Trusted by" only when `lib/proof.ts` lists real customers.
- `.btn-primary`: main action. `.btn-ask`: approves or sends. One of each per view at most.
- `components/ui/Identity` and `ui/kit` Avatar: initials on the kind colours.

## Controls
Every button, field and dropdown is 32, 40 or 48px tall (`--c-sm`, `--c-md`, `--c-lg`), radius `--c-r`, weight 550. On phones the small and medium sizes grow for touch. Do not set a control's height by hand.
- `components/ui/Select`: the only dropdown. Never use a native `<select>`.
- Menus and popup lists use `--menu-r`, `--menu-pad`, `--menu-item` and `--menu-item-r`.

## Layout
Prefer one bordered list with rows over a grid of equal cards. Do not nest cards. No gradients, no fake browser chrome.

## Photographs
Show the people and places FreshLien users write to. Never caption one with a name, or place it so the person looks like a customer giving an endorsement. Sources and licences: `public/photos/CREDITS.md`.

## Motion
150 to 250ms, ease-out, for state changes. Respect `prefers-reduced-motion`.

## Workspace rules

- Every page uses the same width and top margin (`--page-max`, `--page-spacing` in `console.css`), so the left edge never moves between pages. The deck builder is the one exception.
- The sidebar has the logo at the top and Plan & billing, Settings, Log out and the account at the bottom. Log out is always visible.
- Numbers show their real value from the first frame. No counting up.
- No small label above a page title. On Autopilot, work comes first and totals second.
