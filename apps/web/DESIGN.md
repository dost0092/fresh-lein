# FreshLien design

Direction: a street of doors. Every buyer is behind one, FreshLien finds the right door, and it opens. On the public site that means real photographed doors at one scale on one pavement, white by day and dark by night. Inside the app you are on the same street, calmer: a white or black ground, pale lines, soft ink, and a little colour taken from the doors. Yellow marks only what waits for you, blue is what is on or measured, teal is what is running, and initials take a pale tint. Never a coloured page, sidebar or envelope. Red is only a real error. Photographs and logos keep their colours. The doors are its only large pictures, with stamps on letters and prices. The product is the email a person reads before it goes out, so that email is always shown. Tokens live in `src/app/globals.css` (shared) and `src/app/console.css` (app sizes and colours). This file says how to use them.

## Colour
| Token | Meaning |
|---|---|
| `--ask` | The yes. On the public site, the room behind an open door. In the app, only what waits for the user: approve, launch, send, unanswered count. |
| `--k1` to `--k5` | Marketing illustrations only. Text on them is always `--k-ink`. Never used in the app. |
| `--t1` to `--t5` | App only. Pale door tints behind initials, always with their own `-ink`. Picked by `lib/tint.ts`, so a name keeps its colour. |
| `--fg` / `--bg` | Ink and ground. The app’s ink is a soft near-black. An ink fill is the main action. |
| `--signal` | Ink on the site. In the app, door blue: switches, focus, charts and progress. A text link is still told by its underline. |
| `--blue` | FreshLien blue, for the logo and large marketing areas only. |
| `--rail` `--rail-on` `--pave` `--room-ink` `--room-text` | App only, set in `console.css`. The rail, its chosen tile, the pavement, and the room behind an open door with its text. |
| `--edge` | App only. The one pale line above a list or around a letter. Always 1px. Never ink. |
| `--post` | App only. The soft grey of a postmark. |
| `--ok` `--warn` `--danger` | Status only, always beside a word. |

## Type
Mona Sans at its normal width for everything. Headlines are medium (`--head`, 560), pulled in a little (`--track-xl` for page headlines, `--track-md` for smaller ones) with a line height of 1.02 to 1.2. Body text is 450 and opened a little (`--track-sm`); a word that matters is 600. Nothing is heavier than 600 except the logo. Do not bring back wide or heavy headlines. Geist Mono is for code and keyboard hints. No uppercase labels, no serif, no `tabular-nums` (it slashes the zero in this face).

## Components
- `landing/Hero`: the line on the left, one sentence and the website field on the right. The sentence names all three jobs in plain words; the data searched (105M+ companies, 80M+ decision makers) is the small line under the field. The field is one long pill with the yellow button resting inside it, with no icons; on a phone the button goes under the field, inside the same outline. Do not bring back bold figures in a grey paragraph or a globe in this field.
- `landing/Street`, right under it: seven doors, each a kind of buyer. Investors stand in the centre and start open, with Property buyers and AI startups beside them, then Medical and Gyms, then Finance teams and Salons. Opening one shows an example email inside. The booking-app emails and the US Census counts come from the scan's own code (`lib/doors.ts`); the investor, property and finance emails are the published examples in `lib/site.ts`. The AI startup email is written in `lib/doors.ts`. The email behind a door is always written to the person named on it. Always say they are examples. Never show an invented reply. The door opening is the page's one big movement.
- `landing/Places`: a shop, an office and a home at different heights on one ground line, for the three jobs.
- `landing/Letterbox`: the approval step. The letter goes through the slot only after Approve. All positions are measured from the slot in the photo, so do not swap the photo without measuring again.
- `landing/Welcome`: the last section is the yellow room behind the door.
- Rejected by the owner, do not bring back: a map of coloured tiles, a blue frame, a sky with paper planes, stock photographs with invented replies, floating cards, a centred headline over a screenshot, an empty centred headline.
- `scan/Scan`: three steps and no more, each one a door on a pavement (`scan/Steps`): Your business, Who buys, First email. A door is shut while it waits, ajar with a live line beside it while it works, and open when it is done, with what was found standing in it (your logo, matching companies' logos, a letter). The doors are also the way back between steps, and the page moves on by itself until someone picks one. One step shows at a time, on the page itself, as plain rows. The email is the only thing with a surface, and it is written in front of you once. Show only what really happened: no invented quotes, timers or "spots left". The same component runs in the app from New campaign.
- `doors/Doorway`: the one door part, used everywhere. Closed it is a photograph; open it swings back on a yellow room (`--doorlight`). Yellow behind a door always means "someone said yes" or "you chose this". `lib/doorArt.ts` says which door belongs to which goal; keep them the same on every page.
- `landing/Journey`: a street that follows the scroll, from your website to a booked call. Four steps.
- `landing/Trusted`: the moving strip under the street. Customer logos when `customers` in `lib/proof.ts` has entries; until then, the founder's own client history: a small grey landmark (`landing/Landmark`) and one line of text for each region, as quiet as a logo row. The owner rejected blue plates and large coloured icons with big numbers. Never show firms that are not customers.
- `landing/DealRoomIntro`: the Data Room is a door you can shut.
- `Prices`: four fixed columns, $150, $300, $500 and Custom, each an outlined panel with its own stamp. No slider: 8¢ an email is the whole explanation.
- `landing/Network`: `Integrations` puts a brass doorbell beside a plain list of tools; `Network` is the short row.
- `Booking` on `/book`: one frame, three panes. The knocker and the promise on the left, the month in the middle, times on the right; the form then takes the last two. Yellow only on Next and Book.
- `auth/AuthShell`: the door opens when the email address is complete.
- `.btn-primary`: main action. `.btn-ask`: approves or sends. One of each per view at most.
- `components/post/Post`: inside the app a campaign is a letter. `Stamp`, `Postmark` and `Envelope`; `GOAL_POST` gives each kind of person its stamp and paper colour. Coloured paper is for the public site; in the app `--letter` makes every envelope white, or black with white lines in dark. Paper is never yellow. Doors are for people and kinds of people; stamps and envelopes are for the letters themselves.
- `components/GoalPicker` and `DoorPicker` in New campaign: six doors, one for each kind of person (`GOAL_DOOR`). The chosen one is open.
- `app/Compose` and `app/new`: one question a screen (Who, What you offer, Read and send) beside an envelope that fills in as you answer. One solid button, at the end (`--ask`, yellow).
- `app/WarmUp`: a sent campaign before its first email. The envelope is postmarked with the real time it arrived; steps move only on the campaign’s real status, and past the hour it says it is taking longer.
- `app/DoorRow`: the app’s signature, and the same street as the homepage: photographed doors on one pavement, the count and name written on the pavement. The open door shows the actual letter and its one button. The room is the same yellow as the homepage (`--room-ink`, `--room-text`). Autopilot has a door for each place a person can be; Pipeline has the small street, where opening a door filters the list.
- `app/Counter`: `DoorLetter` is the letter written on the wall of the open room; `Pile` is the rest, as plain envelopes under the street. Picking one brings it to the door.
- `app/Counter` `StampSheet`: today's sending limit as a sheet of stamps. Used ones are cancelled. Past 60 a day one stamp stands for several emails, and it says so.
- `app/ReviewPanel`: approving a campaign. The postmark strikes the stamp only after the server says yes, then the letter leaves.
- `app/Engine` `Round`: steps on one line. Solid while we work, broken while we wait, solid again where it comes to you.
- Tables are ruled like a ledger (`console.css`): one pale line under the headings, inside one outlined panel. `data-plain` turns it off, as in the PDF report.
- Status is a dot and a word: teal is running, yellow waits for you, hollow is quiet.
- Rejected by the owner for the app: green walls, coloured envelopes, red ink, and later black slabs and thick black lines (“too blackish”).
- Names of pages and stages stay plain (Inbox, Pipeline, Needs reply). The post office is in how it looks, not in new words to learn.
- `components/app/GoalMark`: a campaign’s door (`CAMPAIGN_DOOR`), the same on every page and on the site. Faded when the campaign is off.
- `Sheet.WaitingRows`: lists load as the shape of a list, never as one grey slab. A number that can’t be read says “Updating”, never a dash.
- `Tag`: a dot and a word. No filled pill.
- `components/app/Overview`: figures are written on one line, the number and then what it counts. No tiles, no dividers. An underlined label can be clicked.
- `components/ui/tabs.module.css`: the one tab style. Words on the page, the chosen one with a 3px ink line. Inbox folders are filters, so they are chips.
- `Blank` with `photo`: the first empty state on a page, with an open door or a street photo. Filtered lists and small panels stay plain.
- `components/ui/Glide` (AutoAnimate): a list whose rows glide to their new place when they are filtered or move stage. Use it for lists, not for page loads.
- `components/ui/Identity` and `ui/kit` Avatar: a company's own logo, or initials on one neutral.

## Controls
Every button, field and dropdown is 32, 40 or 48px tall (`--c-sm`, `--c-md`, `--c-lg`). Shape says what a thing is:
- Pill (`--pill`): anything you press, plus search fields and filter chips.
- 12px (`--c-r`): anything you type or choose in, and rows inside a menu.
- 20px (`--panel-r`): a panel, a letter, a menu, a framed list. 24px for the largest ones: prices, booking, the footer.
- 4px (`--tag-r`): a small label.
- Photographed doors stay square.

A button shrinks very slightly while pressed. Panels have a pale outline, not a shadow; only things that float have a shadow.
On phones the small and medium sizes grow for touch. Do not set a control's height by hand.
- `components/ui/Select`: the only dropdown. Never use a native `<select>`.
- Menus and popup lists use `--menu-r`, `--menu-pad`, `--menu-item` and `--menu-item-r`.

## Layout
Prefer one bordered list with rows over a grid of equal cards. Do not nest cards. No gradients, no fake browser chrome. Space in steps of 4px, with 20px at the sides of a panel.

The public site ends on one dark, rounded footer set in from the edges, the same in both themes.

## Photographs
Show the people and places FreshLien users write to. Never caption one with a name, or place it so the person looks like a customer giving an endorsement. Sources and licences: `public/photos/CREDITS.md`.

## Motion
150 to 250ms, ease-out, for state changes. Doors and the letter take about a second. Respect `prefers-reduced-motion`.

## Workspace rules

- Every page uses the same width and top margin (`--page-max`, `--page-spacing` in `console.css`), so the left edge never moves between pages. The deck builder is the one exception.
- On a computer the way around is a slim white rail (80px) with one pale line beside it. A round outlined plus starts a campaign; then the five daily pages, then Materials, Reports and More, which open a small panel beside the rail. Each is a 20px thin line icon on a 32px square with a 12px name under it. The space between two places (up to 16px, set by the window's height) is always wider than the space between an icon and its name, so each pair reads as one. The place you are in has a soft cool grey square (`--rail-on`); its name does not turn bold. Only the account picture sits at the bottom; emails left joins it on tall windows. Settings is under More. Log out, settings and emails left are always in the account menu. Greys in the app are neutral or slightly cool, never cream or beige. A new page goes into one of the three panels, not onto the rail.
- On a phone the same pages are a full list with group names.
- Numbers and rows show from the first frame. No counting up, no rows arriving one by one.
- A page has a line under its title only when it says something the title does not.
- Page titles in the app are set like the homepage headline, and on Autopilot the title is what needs you. A long list sits in one outlined panel, never a box inside a box. In Inbox the people are on a soft grey panel and the open one is a shade deeper (`--rail-on`); the emails have no boxes, only who, when and the words, and the answer stays in view under them.
- No small label above a page title. On Autopilot, what needs you comes first, then where everything else is, then starting something new.

## App rules from the December critique

- Two lines in one chart never share a colour: volume is `--series-2` (grey), the line that matters is solid blue. A comparison with an earlier period is dashed.
- The same word means the same count. "Interested" is everyone who said yes; the door on Home counts only those with no call booked, and says so.
- The next thing to do is on screen without scrolling at 1280x800: Home shows "Read and approve", Inbox shows the reply and Send.
- People waiting for an answer come first in a list. "Answer" is a solid button; every other next step is an outline.
- The site and the app share one ground (white, or black in dark), one pavement (#dcdcdc / #1f1f1f) and one yellow.
- State is said once per page. A campaign shows one status line under its name, not a badge and a line.
- Money always has two decimals. Dates are "Dec 13". Notes beside a heading start with a capital.
- On a phone, tabs wrap; they never run off the edge.

## Settings and small details

- Settings shows one section at a time (`?tab=`), named in plain words. Every setting has a line in `components/app/settingsIndex.ts`, so search finds it by what it does.
- A setting is a row: name and one short line on the left, one control on the right. A choice saves the moment it is made. Typed text waits for Save, and that bar appears only when something changed.
- On or off is `Switch` in `ui/kit`. Never add a setting that does nothing yet.
- Show what a setting does where you can: the example reply changes as you pick a greeting or sign-off.
- Sending waits a few seconds and offers Undo and Send now. Leaving the page sends it; it is never lost.
- Press ? for the shortcuts. A new shortcut goes in `components/app/Shortcuts.tsx` in the same change.
- Log out ends this browser's session only. Log out everywhere is its own row in Settings, Account.
