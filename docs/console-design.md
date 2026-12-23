# FreshLien console

> **Old audit, kept for history.** Do not take colours, sizes or component rules from this page: several are out of date. Use [DESIGN.md](../apps/web/DESIGN.md).

A founder should be able to enter a website, understand the audience, inspect a draft and decide whether to send. After launch, the same workspace should show replies, campaign state and remaining emails.

## Screen audit

Source review of [main at 3248ce1](https://github.com/dost0092/fresh-lein/tree/3248ce14fb2a4e6bbc6d00d7c49345181e916886/apps/web/src). These are findings and acceptance criteria. A row does not certify a shipped feature or a completed accessibility test.

### First priority · Accuracy and control

| Screen | Gap in the original code | Acceptance criterion |
| --- | --- | --- |
| Home page | The badge narrowed the audience to one technology. The headline implied free customers. The plane looped every 15 seconds. | Address startups across industries. Name the offer in emails. Keep the website field still and honor reduced motion. |
| Website scan | The domain was read only on mount. Timed progress copy included database sizes even if no provider returned records. | A changed URL resets the run. Show actual matches and distinguish an unavailable search from zero matches. Never send during a scan. |
| Autopilot | A 54 px website field in a gradient panel dominated the review queue. | Keep website entry, manual brief and approvals together. Leave “Build my plan” disabled until input is valid. |
| New campaign | A 20 px corner radius, tinted summary and translucent action bar made launch look like another navigation step. | Separate planning from sending. Put the audience, email, daily limit and credit impact before the yellow launch action. |
| Campaign detail | A 30 px title and 275 px inspector rail took space from the results. | Keep status and pause or resume visible. Give the result panel the full working width. |
| Plan & billing | The balance denominator used the larger of current balance and allowance. A top-up could look like a new quota. | State spendable emails and plan allowance separately. Show cost before checkout. |
| Sending | Sender settings, suppression rules and provider data shared one long page. | Keep operator data restricted. Surface block-list errors beside the corresponding field. |
| Clients | Account creation and approval rows repeated the same primary label. | Keep access changes restricted to administrators. Identify the affected account and disable repeated submission. |

### Second priority · Frequent work

| Screen | Gap in the original code | Acceptance criterion |
| --- | --- | --- |
| Navigation and search | A 248 px sidebar used static group labels. Palette theme changes wrote directly to the document and storage. | Collapse groups, keep the active page discoverable and synchronize appearance controls. Retain project selection, email balance and sign-out. |
| Campaigns | Summary cards and segmented filters both changed the same list. Table headers were static. | Keep filter state synchronized, put the count near search and show clear filters for an empty result. Indicate any supported sorting. |
| Inbox | The split view reserved 360 px for conversations with a 560 px minimum height. | Keep the thread readable at narrow widths. Provide a clear return to the conversation list and accessible previous and next controls. |
| Pipeline | At 1210 px the column headers and one field disappeared. | Preserve the person's identity, stage, next action and date in the compact layout. |
| Hot leads | Six-column rows were at least 62 px high. Below 860 px campaign and time disappeared. | Keep identity and actions visible. Make secondary information reachable from the conversation. Export only visible results. |
| Settings | The independent 29 px page title and 190 px side index duplicated navigation. Project and profile saves had different scopes. | Use a horizontal section band and two-column field groups. Make the save scope explicit. Stack fields on phones. |
| Integrations | Every disconnected service had a primary button. The setup sheet used 18 px corners. | Keep recognizable service icons and status. Reserve primary emphasis for the current setup action. |
| Analytics | View, period and chart format had equal visual weight. Range captions could exceed available history. | Keep page navigation separate from chart controls. Label the actual date span and preserve the table alternative. |

### Third priority · Supporting screens

| Screen | Gap in the original code | Acceptance criterion |
| --- | --- | --- |
| Data room | Gradient room marks competed with file status. Tabs used their own selection style. | Use a consistent band for files, sharing, activity and verification. Keep link creation explicit. |
| Deck builder | A 29 px introductory heading and gradient footer framed the form. | Keep the editor compact while preserving the typography of exported slides. |
| PDF report | The screen controls and large print typography share a route. | Scope console styles to controls. Keep incomplete reports from exporting and omit navigation in print. |
| Agent and canvas | The chat greeting grew to 42 px. Canvas returned a blank view while workspace data loaded. | Use the page title scale and bounded loading feedback. Preserve board selection. |
| Welcome | A legacy route renders nothing while redirecting. | Ensure sign-up reaches Autopilot directly, with no second setup wizard. |

## Layout and tokens

[Console CSS](../apps/web/src/app/console.css) defines the light and dark variables under the workspace marker. Use the token names in feature styles so theme changes apply to controls, dialogs and menus together.

| Purpose | Token roles |
| --- | --- |
| Canvas and hierarchy | `--bg` canvas, `--bg-2` panel, `--surface` inset or header, `--bg-3` selection. |
| Reading and boundaries | `--fg` primary, `--fg-2` secondary, `--muted` context, `--line` divider, `--input-line` field edge. |
| Actions and status | `--fg` ink for main actions, `--signal` FreshLien blue for selected items, progress, links, focus and charts, `--ask` yellow (also `--execute`) only for approve, launch, send and unanswered counts, `--ok` success, `--warn` caution, `--danger` failure. Use the corresponding ink on solid actions and soft fills for status labels. |
| Typography | Mona Sans (`--font-sans`) for all text, 14.5/21 body. Use weight 400 for text, 500 for controls and 600 to 650 for headings. Use Geist Mono (`--font-mono`) for code and keyboard hints. Do not use tabular figures: this face slashes the zero. |
| Rhythm and depth | `--unit` 4, `--gutter` 32 or 16, `--r-sm` 8, `--r-md` 10, `--r-lg` 14. Reserve `--shadow-lg` for floating layers. |

### Layout rules

- **Workspace** — Keep the account, project and search above grouped navigation. Keep the remaining email count and help available below the scrollable groups. Use a drawer on small screens.
- **List and detail pages** — Use the [shared header](../apps/web/src/components/app/Sheet.tsx) with one descriptive line. Place section links below it, then scope controls and results. Keep the current project and active filter readable together.
- **Settings** — Cap form content at 808 px. Split each row into one part explanation and two parts controls with a 24 px gap. At mobile widths place the explanation above the field. Keep profile and project changes independent.
- **Scan and campaign** — Keep the site domain visible. Show the suggested buyer group, matching companies, contacts and draft in order. Public visitors can book a demo. Approved users can continue to campaign review. Neither action should send email.

## Component targets

All sizes are CSS pixels. At 760 px and below, use 36 high primary actions, 32 high compact actions and 40 high fields. Apply the shared states below to interactive parts of each component. Allow multi-line content and zoom to increase heights. Static headings, status text and panels do not receive keyboard focus.

| Component | Default geometry and behavior | State detail |
| --- | --- | --- |
| Button | 32 high, compact 28, radius 6, icon 16, gap 6. | Blue primary, grey secondary, green only to start execution. Retain width while busy. |
| Input | 36 high, radius 6, horizontal inset 12, label 14/20. | Use a persistent label and associated error. Keep typed content on failure. |
| Select | Same as input, with 32 reserved for the caret. | Preserve keyboard selection and show the selected value when closed. |
| Segmented control | 32 high, 2 inset, 2 gap, 26 high options, radius 4. | Pressed option has a contrasting surface and border. Use named buttons with `aria-pressed`. |
| Section navigation | 48 high neutral strip, 32 high items, radius 6, icon 16. | Mark anchor links with `aria-current`. True tab panels use `aria-selected`, arrow keys and associated panel IDs. |
| Badge | 12/16 text with 2 vertical and 6 horizontal inset, radius 4. | Pair status color with text. Do not turn unknown counts into zero. |
| Card | 1 border, radius 8, padding 16. | No elevation. Only clickable cards change border on hover. Replace content with a same-size skeleton while loading. |
| Table | Radius 12, header 48, rows at least 56, inset 16. | Put filter and count together. Use `aria-sort` on the sorted heading. Include checkboxes only for real bulk actions. Keep overflow local. |
| Accordion | Summary at least 40 high with 16 chevron, body inset 16. | Use native details or a named button with expanded state. Keep collapsed cost or limit visible. |
| Banner | Radius 8, border 1, inset 12, icon 16. | Use amber for a warning, red for failure and a short recovery action. Announce errors once. |
| Empty state | Inset 24, title 16/24, gap 8. | Provide one primary next step. A filtered list offers reset. A failed request offers retry. |
| Command palette | Horizontally centered floating panel, max width 580, radius 8, search row 48, result rows at least 32. | Group destinations and actions. Support keyboard selection, Escape and focus return. Describe empty results. |
| Sidebar | Width 220, rows 28, radius 6, icon 16, label 13/20. | Use neutral active fill, current-page semantics and expanded states. Close the mobile drawer on navigation. |
| Page header | Inset 24 desktop, 16 mobile. Title 20/24, gap 4 to description. | Wrap actions below on narrow screens. Keep one primary action per task. |
| Sticky action bar | Border above, inset 12, gap 8. Reserve at least 56 below the last field. | Account for safe areas and wrapping. Prevent duplicate execution and keep the draft after an error. |

### Shared interaction rules

- Hover darkens a filled action or tints a neutral row. Pressed controls retain their dimensions. Selection persists after pointer exit.
- Keyboard focus uses a visible 2 px ring with 2 px clearance. Give icon buttons accessible names. Keep keyboard shortcuts inactive during text entry.
- Disable unavailable actions with native disabled semantics and a readable neutral fill. Explain consequential restrictions near the action.
- While loading, mark the region busy, preserve its size and announce meaningful changes politely. Keep retryable failures distinct from empty data.
- Check both themes for at least 4.5 to 1 text contrast and 3 to 1 contrast for meaningful non-text indicators. Test keyboard order, 200% zoom, narrow layouts and reduced motion before release.
