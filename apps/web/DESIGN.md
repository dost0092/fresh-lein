# FreshLien design

Direction: a street of doors. Every buyer is behind one, FreshLien finds the right door, and it opens. On the public site that means real photographed doors at one scale on one pavement, white by day and dark by night. In the app it stays quiet: ink on white with FreshLien blue. The product is the email a person reads before it goes out, so that email is always shown. Tokens live in `src/app/globals.css` (shared) and `src/app/console.css` (app sizes). This file says how to use them.

## Colour
| Token | Meaning |
|---|---|
| `--ask` | The yes. On the public site, the room behind an open door. In the app, only what waits for the user: approve, launch, send, unanswered count. |
| `--k1` to `--k5` | Marketing illustrations only. Text on them is always `--k-ink`. In the app, initials and icons are neutral. |
| `--fg` / `--bg` | Ink and ground. An ink fill is the main action. |
| `--signal` | FreshLien blue, the second colour: links, focus, charts, the chosen row, and a yes. |
| `--blue` | The same blue for large areas with white text (sign-in). Same in both themes. |
| `--ok` `--warn` `--danger` | Status only, always beside a word. |

## Type
Mona Sans for everything. Headlines are wide (`font-stretch` 108 to 116%) at weight 620 to 640. Geist Mono is for code and keyboard hints. No uppercase labels, no serif, no `tabular-nums` (it slashes the zero in this face).

## Components
- `landing/Hero`: the line on the left, one sentence and the website field on the right. The sentence names all three jobs in plain words; the data searched (105M+ companies, 80M+ decision makers) is the small line under the field. The field is square like the doors and its button is a yellow doorway, with no icons. Do not bring back bold figures in a grey paragraph or a rounded field with a globe.
- `landing/Street`, right under it: seven doors, each a kind of buyer. Investors stand in the centre and start open, with Property buyers and AI startups beside them, then Medical and Gyms, then Finance teams and Salons. Opening one shows an example email inside. The booking-app emails and the US Census counts come from the scan's own code (`lib/doors.ts`); the investor, property and finance emails are the published examples in `lib/site.ts`. The AI startup email is written in `lib/doors.ts`. The email behind a door is always written to the person named on it. Always say they are examples. Never show an invented reply. The door opening is the page's one big movement.
- `landing/Places`: a shop, an office and a home at different heights on one ground line, for the three jobs.
- `landing/Letterbox`: the approval step. The letter goes through the slot only after Approve. All positions are measured from the slot in the photo, so do not swap the photo without measuring again.
- `landing/Welcome`: the last section is the yellow room behind the door.
- Rejected by the owner, do not bring back: a map of coloured tiles, a blue frame, a sky with paper planes, stock photographs with invented replies, floating cards, a centred headline over a screenshot, an empty centred headline.
- `scan/Scan`: three steps and no more, each one a door on a pavement (`scan/Steps`): Your business, Who buys, First email. A door is shut while it waits, ajar with a live line beside it while it works, and open when it is done, with what was found standing in it (your logo, matching companies' logos, a letter). The doors are also the way back between steps, and the page moves on by itself until someone picks one. One step shows at a time, on the page itself, as plain rows. The email is the only thing with a surface, and it is written in front of you once. Show only what really happened: no invented quotes, timers or "spots left". The same component runs in the app from New campaign.
- `doors/Doorway`: the one door part, used everywhere. Closed it is a photograph; open it swings back on a yellow room. Yellow behind a door always means "someone said yes" or "you chose this". `lib/doorArt.ts` says which door belongs to which goal; keep them the same on every page.
- `landing/Journey`: a street that follows the scroll, from your website to a booked call. Four steps.
- `landing/Trusted`: the moving strip under the street. Customer logos when `customers` in `lib/proof.ts` has entries; until then, the founder's own client history: a small grey landmark (`landing/Landmark`) and one line of text for each region, as quiet as a logo row. The owner rejected blue plates and large coloured icons with big numbers. Never show firms that are not customers.
- `landing/DealRoomIntro`: the Data Room is a door you can shut.
- `PricingDial`: each plan is a postage stamp. The postmark lands on the plan that fits the slider.
- `landing/Network`: `Integrations` puts a brass doorbell beside a plain list of tools; `Network` is the short row.
- `DemoCalendar`: a door knocker, then the calendar at full width.
- `auth/AuthShell`: the door opens when the email address is complete.
- `app/Engine`: one door, a little more open at each step.
- `.btn-primary`: main action. `.btn-ask`: approves or sends. One of each per view at most.
- `components/GoalPicker`: six doors on one pavement, each with its name under it. The chosen one opens.
- `components/app/GoalMark`: a campaign's door, one per kind of person, the same on every page. Faded when the campaign is off.
- `Tag`: a dot and a word. No filled pill.
- `components/app/Overview`: figures sit on the page between two hairlines, never in cards.
- `Blank` with `photo`: the first empty state on a page, with an open door or a street photo. Filtered lists and small panels stay plain.
- `components/ui/Glide` (AutoAnimate): a list whose rows glide to their new place when they are filtered or move stage. Use it for lists, not for page loads.
- `components/ui/Identity` and `ui/kit` Avatar: a company's own logo, or initials on one neutral.

## Controls
Every button, field and dropdown is 32, 40 or 48px tall (`--c-sm`, `--c-md`, `--c-lg`), radius `--c-r`, weight 550. On phones the small and medium sizes grow for touch. Do not set a control's height by hand.
- `components/ui/Select`: the only dropdown. Never use a native `<select>`.
- Menus and popup lists use `--menu-r`, `--menu-pad`, `--menu-item` and `--menu-item-r`.

## Layout
Prefer one bordered list with rows over a grid of equal cards. Do not nest cards. No gradients, no fake browser chrome.

## Photographs
Show the people and places FreshLien users write to. Never caption one with a name, or place it so the person looks like a customer giving an endorsement. Sources and licences: `public/photos/CREDITS.md`.

## Motion
150 to 250ms, ease-out, for state changes. Doors and the letter take about a second. Respect `prefers-reduced-motion`.

## Workspace rules

- Every page uses the same width and top margin (`--page-max`, `--page-spacing` in `console.css`), so the left edge never moves between pages. The deck builder is the one exception.
- The sidebar has the logo at the top and Plan & billing, Settings, Log out and the account at the bottom. Log out is always visible.
- Numbers and rows show from the first frame. No counting up, no rows arriving one by one.
- A page has a line under its title only when it says something the title does not.
- No small label above a page title. On Autopilot, work comes first and totals second.
