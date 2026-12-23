# FreshLien design

The one source for how FreshLien looks and behaves. If another document disagrees, this one is right. If this file disagrees with the code, check the code and fix this file.

**The idea:** ink on white, FreshLien blue as the second colour, real photographs, and the working product in front. What the user gets is an email and a "yes", so show those. It should look like one confident company made it, not like a template.

## Colour
Tokens live in `src/app/globals.css`. Use the token, never the hex.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#ffffff` | `#101412` | Page |
| `--bg-side` | `#f5f7f5` | `#0b0e0c` | Sidebar, quiet sections |
| `--bg-3` | `#f0f3f1` | `#202622` | Hover, neutral fill |
| `--fg` | `#131a16` | `#f0f4f1` | Text and main buttons |
| `--fg-2` | `#38423d` | `#c6cfca` | Secondary text |
| `--muted` | `#5f6a64` | `#98a49d` | Supporting text |
| `--faint` | `#68736d` | `#7f8b84` | Placeholders. Do not go lighter: contrast fails. |
| `--line` | `#e5e9e6` | `#242b27` | Borders |
| `--signal` | `#254db5` | `#99baff` | Selected, links, focus, progress, charts, one word in a headline |
| `--blue` | `#254db5` | same | Large blue areas with white text |
| `--ask` | `#ffd21f` | same | Waiting for the user: approve, launch, send. Nothing else, apart from text selection. |
| `--ok` `--warn` `--danger` | | | Status only, always beside a word |
| `--k1` to `--k5` | | | Avatars only, with `--k-ink` text |

The theme is `data-theme` on `<html>`. New visitors start in light.

## Type
Mona Sans for everything. Geist Mono only for code and keyboard hints.

| Where | Size | Weight and shape |
|---|---|---|
| Home headline | `min(10.4vw, 150px)`, `19.5vw` on two lines on phones | Line height .98, tracking -.055em |
| Large headings (`.h-display`) | `clamp(40px, 6.1vw, 84px)` | 640, stretch 112%, tracking -.035em |
| App page title | `clamp(23px, 2vw, 28px)` | 600 |
| Body | 15px site, 14.5px app | 400 |
| Buttons | 13, 14 or 16px | 550 |
| Smallest text | 11px | |

No uppercase labels, no serif, no `tabular-nums` (it slashes the zero in this face).

## Sizes
- **Controls:** `--c-sm` 32, `--c-md` 40, `--c-lg` 48px, radius `--c-r` 8px. Do not set a control's height by hand. The home page website field and the Book a demo button beside it are the one larger pair.
- **Menus:** `--menu-r` 12, `--menu-pad` 6, `--menu-item` 36, `--menu-item-r` 8px.
- **Radius:** `--r-sm` 8, `--r-md` 10, `--r-lg` 14px. Photographs on the home page use 14px.
- **Site width:** `.container`, 1328px with 32px sides (16px on phones). Space between sections is `--section-y`, 144px (96px on phones).
- **App width:** `--page-max` 1180px, top space `--page-spacing` 28px, side space `--gutter` 32px (16px on phones).
- **Shadows:** only on things that float, such as menus and dialogs.

## Parts to reuse
| Need | Use |
|---|---|
| Main action | `.btn .btn-primary` (ink). At most one per view. |
| Approve, launch, send | `.btn .btn-ask` (yellow). At most one per view. |
| Other actions | `.btn .btn-ghost`, or `.btn .btn-quiet` for the lightest |
| Button sizes | `.btn-sm`, default, `.btn-lg`, and `.btn-icon` for icon only |
| Dropdown | `components/ui/Select`. Never a native `<select>`. |
| Icon | `<Icon name size>` from `components/Icon`, sizes xs 12, sm 14, md 16, lg 20, xl 24 |
| Text field | `.input` or `.textarea` inside `.field` |
| App page | `Sheet`, then `Section`, `Panel` and `Row` from `components/app/Sheet` |
| Empty page, message | `Blank` and `Notice` from `components/app/Sheet` |
| Loading, error | `Skeleton` and `InlineError` from `components/ui/kit` |
| Status | `Tag`, `StatusDot`, or `StatusBadge` for campaigns |
| Person, company | `Person` and `CompanyLogo` from `components/ui/Identity` |
| Chart | `components/ui/charts` |
| Site section heading | `SectionHead` from `marketing/landing` |
| Website field | `WebsiteStart`. Used in the hero and the last section. |

```tsx
<button className="btn btn-primary">Save changes</button>
<button className="btn btn-ask">Approve and launch</button>
<Select label="Status" value={status} options={[["all", "All"], ["running", "Running"]]} onChange={setStatus} />
```

## Home page
**Headline: "Find your next yes."** Customers, investors and property buyers are all people you want a yes from, so one line covers three jobs. "yes." is blue.

First screen, top to bottom:
1. The headline, across the full page width, left aligned.
2. One paragraph on the left. The website field and Book a demo on the right.
3. `HeroStage`: three photographs side by side, for Customers, Investors and Property buyers. One is open and shows the email that went out and the yes that came back. The yes is the largest text in the photo.
4. `LogoMarquee`: logos moving left to right, with a pause button. It says "Trusted by" only when `lib/proof.ts` lists real customers.

Rules:
- Cards never cover a face. Each photo's crop is set in `heroStage.module.css` for open, closed and phone.
- Keep the "Example" label. The people and emails are made up.
- Book a demo stays in the hero, the navigation and the last section.
- `opengraph-image.tsx` and `lib/seo.ts` carry the same message. Change them together.

## The app
- **Sidebar:** the logo at the top, then grouped links. Plan & billing, Settings, **Log out** and the account at the bottom. Log out is always visible.
- **Top bar:** breadcrumbs, then search in a fixed place (⌘K).
- Every page has the same width and top space, so the left edge never moves. The deck builder is the one exception.
- Work comes first and totals second. Show numbers at their real value at once.
- No small label above a page title. A back link is fine.
- Pipeline stages come only from `lib/stages.ts`: sales ends Demo, Won; fundraising ends Due diligence, Committed; property ends Viewing, Offer made.
- Show the audience, the email, the daily limit and the cost before the yellow launch button.

## Layout
Prefer one bordered list with rows over a grid of equal cards. Do not put cards inside cards. No gradients except a dark fade that keeps text readable on a photo. No fake browser windows.

On small screens, stack and keep the person's name, status and action visible. The page never scrolls sideways.

## Photographs
Show the people and places FreshLien users write to. Do not present a photo as a real customer or an endorsement: names shown with one are made up and labelled "Example". Record every source and licence in `public/photos/CREDITS.md`.

## Motion
150 to 250ms, ease-out, for changes of state. The hero panels take 600ms. Everything respects `prefers-reduced-motion`. Nothing loops except the logos, the product tour, live status dots and loading states.

## Words
Plain words and short sentences. A button says what happens: "Scan my website", "Approve and launch". Errors say what went wrong and what to do. Emails follow `lib/writing.ts`, which lists banned phrases.

## Every interactive part
- Works by keyboard, with a visible 2px focus ring. Icon buttons have a name.
- Has hover, focus, disabled, loading, empty and error states. Its size stays the same in all of them.
- Failed forms keep what the user typed.
- Text contrast is at least 4.5 to 1 in both themes.

## Tried and rejected by the owner
A map of coloured tiles. A two-column hero with a gap. A blue frame around the hero. A sky with paper planes. A centred headline over a product window.
