# UI Context

Source of truth for Plume's look and feel. It replaces the earlier draft `plume-ui-context.md`. The source documents (`project-overview.md`, `architecture.md`, `featurelist.md`) do not prescribe a brand, so the palette, typeface, logo and component styles below are **proposals** until the team confirms them. Behavior and honesty rules are not proposals: they come from `architecture.md`, `code-standards.md` and `ai-workflow-rules.md`, and they win over anything in this file. Layouts for every screen are in `wireframe.md`.

## Design idea

Plume's credibility depends on one thing: the reader can always tell where a piece of content comes from. So the interface has one memorable device, a **provenance style** that is applied to every value, number and entry:

| Kind of content | Look | Label (always text) |
| --------------- | ---- | ------------------- |
| **Source data**: a value Carbon Mapper (or UNEP) provided | Plain text on a white card with a solid border. | The card footer names the source, original plume ID and fetch time. |
| **Not provided**: the source gave no value | Muted italic text with a dotted underline. Never `0`, never blank. | The words "Not provided". |
| **Model estimate**: any output of triage or the comparison | Dashed border, soft grey fill, calculator icon. | The tag "Model estimate", with the assumptions listed beside it. |
| **Simulated**: the notification delay, crew visits, repairs, follow-up surveys and field outcomes in the demo | Diagonal hatch background and a tag with a flask icon. On the map, a dashed ring around the point. | The tag "Simulated". |

Everything else stays quiet: a cool off-white page, white cards, one teal accent, no gradients, no illustrations and no decorative charts. The map is the hero of the first screen. The provenance styles are the only place the interface gets visually loud.

## Theme

Light only. There is no dark mode. The design language is calm, technical and credible, like a field-science workbook:

- A cool off-white page (`--bg-base`) with white cards sitting on it.
- A deep blue-black "ink" for text and the one primary button per screen.
- One teal accent (`--accent`) for interaction: links, selection, focus, the active nav item.
- Four stage colors, used only to show lifecycle stage (see Stage colors).
- Corners are softly squared. Pills are used only for tags, status chips and counts, never for buttons.
- Shadows are very light and used only to lift floating things (map popovers, the toast). Cards use a border, not a shadow.
- Motion is limited to responses to the user's action (a panel opening, a toast, the map moving to a selected point). Nothing animates on its own. All motion stops when the user prefers reduced motion.

## Colors

Define every token once as a CSS custom property in `src/ui/styles/tokens.css`, and mirror the same values in the Tailwind config (`theme.extend.colors`). Components must use tokens or the matching Tailwind names and never hardcoded hex values. The contrast ratios in the notes were calculated against the stated background.

### Core tokens

| Role                          | CSS variable          | Tailwind name        | Value     | Contrast note |
| ----------------------------- | --------------------- | -------------------- | --------- | ------------- |
| Page background               | `--bg-base`           | `surface`            | `#F5F7F8` | n/a |
| Card surface                  | `--bg-card`           | `surface-card`       | `#FFFFFF` | n/a |
| Soft surface (rows, panels)   | `--bg-soft`           | `surface-soft`       | `#EAEFF1` | n/a |
| Soft surface, hover           | `--bg-soft-hover`     | `surface-soft-hover` | `#DDE4E8` | ink 12.5:1 |
| Pressed or disabled surface   | `--bg-pressed`        | `surface-pressed`    | `#D3DCE1` | muted 5.1:1 |
| Ink (body text, primary button) | `--ink`             | `ink`                | `#12232E` | 16.1:1 on card, 15.0:1 on page |
| Ink, hover                    | `--ink-hover`         | `ink-hover`          | `#1F3A49` | white 11.9:1 |
| Muted text                    | `--text-muted`        | `ink-muted`          | `#4A5B67` | 7.0:1 on card, 6.1:1 on soft |
| Border (dividers, card edges) | `--border-default`    | `line`               | `#D5DDE2` | Decorative only |
| Border (inputs, controls)     | `--border-strong`     | `line-strong`        | `#6B7C88` | 4.3:1 on card, 3.7:1 on soft |
| Accent                        | `--accent`            | `accent`             | `#0A6670` | 6.7:1 on card, white on it 6.7:1 |
| Accent, hover                 | `--accent-hover`      | `accent-hover`       | `#07525A` | 8.9:1 on card |
| Accent tint (selected rows)   | `--accent-tint`       | `accent-tint`        | `#DDEEF0` | ink 13.5:1 |
| Text on accent tint           | `--text-on-accent-tint` | `on-accent-tint`   | `#06454C` | 9.0:1 |
| Focus ring                    | `--focus-ring`        | n/a                  | `#0A6670` | 2px ring with a 2px white gap |
| Error                         | `--state-error`       | `error`              | `#B42318` | 6.6:1 on card, white on it 6.6:1 |
| Error background and text     | `--state-error-bg`, `--state-error-text` | `error-bg`, `error-text` | `#FDE8E8`, `#9B1C1C` | 6.9:1 |
| Warning background and text   | `--state-warn-bg`, `--state-warn-text`   | `warn-bg`, `warn-text`   | `#FFF4DC`, `#6B3300` | 9.2:1 |
| Warning border                | `--state-warn-border` | `warn-line`          | `#B7791F` | Edge only, never text |
| Info (data-status) background and text | `--state-info-bg`, `--state-info-text` | `info-bg`, `info-text` | `#E6EEF8`, `#1F3F66` | 9.2:1 |
| Info border                   | `--state-info-border` | `info-line`          | `#9DB6D6` | Edge only, never text |

### Stage colors

Each stage has a color, a tint for badges, a **map marker shape** and a text label. Stage is never shown by color alone. The shape makes the four stages readable for color-blind users, and the text label is always present in the legend, the list, the badge and the timeline.

| Stage        | CSS variable           | Tailwind name     | Color     | Tint (`-tint`) | Marker shape | Badge text | Contrast |
| ------------ | ---------------------- | ----------------- | --------- | -------------- | ------------ | ---------- | -------- |
| Indication   | `--stage-indication`   | `stage-indication`   | `#44638A` | `#E6EDF5` | Circle   | "Indication"   | 6.2:1 on white, 5.2:1 on tint |
| Confirmation | `--stage-confirmation` | `stage-confirmation` | `#A44A00` | `#FBEBDD` | Diamond  | "Confirmation" | 5.9:1 on white, 5.1:1 on tint |
| Repair       | `--stage-repair`       | `stage-repair`       | `#7A3E9D` | `#F1E6F6` | Square   | "Repair"       | 7.0:1 on white, 5.8:1 on tint |
| Validation   | `--stage-validation`   | `stage-validation`   | `#1B7A3E` | `#E2F2E8` | Triangle | "Validation"   | 5.4:1 on white, 4.6:1 on tint |

All four stay at 4.5:1 or better against the light basemap (the weakest is Validation at about 4.5:1 against a pale grey base), so a marker needs its 2px white outline to stay clear of busy tiles.

### Provenance tokens

| Role                         | CSS variable        | Value |
| ---------------------------- | ------------------- | ----- |
| Simulated hatch background   | `--hatch-bg`        | `#E1E7EA` with a 135 degree stripe of `--ink` at 8% opacity, 1px line every 7px. Ink text on it is 12.9:1 before the stripe. Keep the stripe at 8% or lighter so text stays at 4.5:1. |
| Simulated tag                | `--tag-simulated`   | `--ink` outline, hatch fill, ink text, flask icon |
| Model estimate fill          | `--model-bg`        | `--bg-soft` with a 1.5px dashed `--border-strong` border |
| Not provided text            | `--text-muted`      | Italic, 1px dotted underline in `--border-strong` |

Simulated status is carried by the hatch, the tag text and the dashed map ring. It never borrows a stage color.

### Color rules

- **Ink `#12232E`** means the main action (the primary button, the current step). One primary button per screen.
- **Teal `#0A6670`** means "you can interact with this" or "this is selected". Do not use it for any lifecycle stage or any provenance style.
- **Stage colors** appear only on stage badges, map markers, the legend, the stage stepper and timeline items.
- **Amber** (warning tokens) is for cached-snapshot notices, missing data that affects a result and form validation hints. **Red** is only for failed requests and blocked actions.
- **The three recommendations are not colored.** Investigate now, Re-survey first and Deprioritize use ink and grey treatments with an icon each (see Components). A green or red recommendation would imply a confidence or severity the app does not have.
- Never rely on color alone. Stage, evidence label, simulated status, model estimate and every error carry a text label, and stage also carries a shape.
- Text must meet 4.5:1 contrast and control borders 3:1. Check each new pairing before using it. `--border-default` is for decorative dividers only. Inputs, selects, outlined buttons, checkboxes and radio circles use `--border-strong`.
- Use `--text-muted` for secondary text. Do not use a lighter grey for any text.

## Typography

One family carries the interface, and a matching monospace carries identifiers and numbers.

| Role                              | Font                          | Variable       |
| --------------------------------- | ----------------------------- | -------------- |
| Headlines, body, labels, UI       | Atkinson Hyperlegible Next    | `--font-sans`  |
| Plume IDs, coordinates, timestamps, numeric values in tables | Atkinson Hyperlegible Mono | `--font-mono`  |

Atkinson Hyperlegible was designed so that look-alike characters (0 and O, 1 and l and I) stay distinct. That is a real need here: plume IDs such as `tan20260908t123622c40s4001-A` are copied, compared and typed into other systems.

- Install the fonts from npm (the `@fontsource` packages) so Vite bundles them and no font host receives a request. Confirm the exact package names and weights on install. If the Next or Mono families are not available, use Atkinson Hyperlegible (400 and 700) and a system monospace.
- Give each font a real fallback stack: `'Atkinson Hyperlegible Next', system-ui, sans-serif` and `'Atkinson Hyperlegible Mono', ui-monospace, monospace`.
- Weights used: 400, 500, 600 and 700.
- Numbers in tables and the comparison use `font-variant-numeric: tabular-nums` so columns line up.
- Use sentence case everywhere. Do not set labels in capitals and do not add small eyebrow labels above headings. The structure of the page (cards, headings, dividers) already carries that information.
- Keep reading lines under 80 characters. The limitations page uses a narrow column for this reason.

| Use                         | Size                | Weight   |
| --------------------------- | ------------------- | -------- |
| Page title (h1)             | 28px, tight leading | 700      |
| Section heading (h2)        | 20px                | 600      |
| Card title (h3)             | 16px                | 600      |
| Body and form text          | 16px                | 400      |
| Table and data text         | 15px                | 400, 500 |
| Secondary text, helper text | 14px                | 400      |
| Smallest allowed (tags, map attribution) | 13px   | 500      |

Nothing is set below 13px, and text under 16px uses `--text-muted` or darker.

## Border radius

| Context                         | Token          | Value                      |
| ------------------------------- | -------------- | -------------------------- |
| Tags, chips, code                | `--radius-sm`  | `4px` (`rounded-sm`)       |
| Inputs, buttons, rows, notices   | `--radius-md`  | `8px` (`rounded` default)  |
| Cards and panels                 | `--radius-lg`  | `12px` (`rounded-lg`)      |
| Map popover, toast, large panels | `--radius-xl`  | `16px` (`rounded-xl`)      |
| Status chips, counts, dots       | `--radius-pill`| `9999px` (`rounded-full`)  |

Tailwind config values: `sm 0.25rem`, `DEFAULT 0.5rem`, `lg 0.75rem`, `xl 1rem`, `full 9999px`. Avoid one-off arbitrary radii. Use the scale.

## Component library

None. No component library such as shadcn/ui or MUI.

- **Styling:** Tailwind CSS 3 with the tokens above in `theme.extend`, installed from npm and bundled by Vite. `darkMode` stays off.
- **Framework:** React 18 and React Router 6 with `BrowserRouter`. Unlike a privacy tool, Plume wants real URLs: detection IDs are public data and appear in `/detection/:id`, so a record can be linked. The host must rewrite unknown paths to `index.html` so a reload on a detail URL works.
- **Map:** MapLibre GL JS is proposed in `architecture.md` (to confirm). Marker shapes are drawn as small icons added to the map (`map.addImage`) and used by a symbol layer, one icon per stage. If that takes too long, fall back to circle markers with the stage colors, keep the text legend and the list, and note the gap against F37.
- **Components:** small hand-built React components in `src/ui/`. Use semantic HTML first: real `<button>`, `<a>`, `<label>`, `<input>`, `<select>`, `<table>`, `<details>`.
- **State:** transient UI state only (selected point, filters, open panels), held in a provider above the router so Back to map keeps the filters. Detections, assumptions and lifecycle data come from the backend. Nothing is written to local storage, session storage, IndexedDB or cookies.

## Component styles

- **Buttons** (rounded `--radius-md`, 40px high, 16px text):
  - *Primary:* `--ink` fill, white text. Hover `--ink-hover`. One per screen.
  - *Secondary:* `--bg-card` fill, `--ink` text, 1px `--border-strong`. Hover `--bg-soft`.
  - *Quiet:* no border, `--accent` text, underline on hover. For "Clear filters" and "Reset to default".
  - *Disabled:* `--bg-pressed` fill, muted text, `cursor-not-allowed`, and the reason is written next to the button (for example "Add a follow-up survey date to continue"). A disabled control never has an unexplained state.
  - Button text says what happens: "Save dispatch decision", "Save follow-up survey", "Download JSON".
- **Text fields, selects, textareas:** `--bg-card` fill, 1px `--border-strong`, `--radius-md`. Visible label above the field. Helper text under it. Focus shows a 2px `--focus-ring` with a 2px white gap. An invalid field gets a `--state-error` border, an icon and a message in words.
- **Number field with unit:** the unit is a fixed suffix inside the field (for example "days", "%"), also readable by screen readers through `aria-describedby`.
- **Stage badge:** `-tint` fill, stage-color text, 1px stage-color border, the marker shape glyph at the left and the stage name. 13px, weight 600.
- **Stage stepper:** four connected nodes, each with the shape glyph and the stage name. Completed stages are filled, the current one has a 2px ring, future ones are outlined. Under the stepper, a one-line status in words, for example "Current stage: Indication. Not yet confirmed."
- **Impact chip:** a small chip near the stepper: "Counts toward impact estimate: No" or "Yes (simulated)". It is read from the backend and never computed in the browser.
- **Recommendation panel:** a card with the dashed Model estimate border. The result is a large text label with an icon, not a button: Investigate now (arrow-right icon, ink fill, white text), Re-survey first (refresh icon, white fill, ink text, 2px ink border), Deprioritize (arrow-down icon, `--bg-soft` fill, ink text). Below it, three plain lists: inputs used, rules that fired, unknowns. No confidence number, bar or gauge.
- **Evidence label:** a small tag with an icon and text. Verified fact (circle-check), Expert opinion (user), Reasonable inference (lightbulb), Hypothesis (flask), Unknown (circle-help). All five share one neutral style (`--bg-card`, 1px `--border-strong`, ink text), so no label looks more certain because of its color. Hypothesis and Unknown additionally use a dashed border, to match their weaker standing.
- **Simulated tag:** hatch fill, 1px `--ink` border, flask icon, text "Simulated". Entries, rows, cards and map popovers that are simulated also get the hatch as a background strip on the card header, never over body text.
- **Model estimate tag:** `--bg-soft` fill, dashed `--border-strong` border, calculator icon, text "Model estimate".
- **Not provided:** the component `MissingValue` renders "Not provided" in muted italic with a dotted underline, and `title`/`aria-label` text "The source did not provide this value".
- **Notices:** a full-width bar or inline card with an icon, a bold lead phrase and one sentence. Variants: *info* (historical data, approximate location, single observation), *warning* (cached snapshot, missing data that affects a result), *error* (request failed, entry blocked). Notices are never dismissible if they carry a data limit.
- **Data table:** 15px text, 1px `--border-default` row dividers, a `--bg-soft` header row, sticky header when scrolling, mono and tabular numbers for numeric columns. On phones a table becomes a stack of labeled rows.
- **Cards:** `--bg-card` fill, 1px `--border-default`, `--radius-lg`, 20px padding. Each card that shows source data ends with a quiet footer line: "Source: Carbon Mapper. Fetched [time]."
- **Source attribution line:** `SourceAttribution` renders "Carbon Mapper, plume ID [id], fetched [UTC time]" in mono at 14px. It appears on every detection card, the list rows' expanded state and the export.
- **Map markers:** 14px, 2px white outline, shape per stage (see Stage colors). Selected marker is 20px with a 3px `--accent` ring. A marker whose lifecycle entries are simulated has a 1.5px dashed ink ring around it. Hover or keyboard focus on a list row highlights its marker, and the reverse.
- **Map legend:** a card over the bottom-left of the map listing the four stage glyphs with their names, plus one row for the dashed ring ("Dashed ring: stage entries are simulated"). It is real text, so a screen reader reads it.
- **Toast:** fixed bottom right, `--ink` fill, white text, check icon, `--radius-xl`, visible for about 4 seconds, announced through a polite live region. Used for "Entry saved", "Assumptions updated" and "JSON downloaded".
- **Timeline item:** a left rail with the stage glyph, then date, stage, outcome in words, details, and a Simulated tag when the entry is simulated. Items are in time order, newest at the bottom.
- **Dialogs:** none in the MVP. Forms are inline, and each states what saving will do. If one is added later, use the native `<dialog>` with a dimmed backdrop and trapped focus.

## Layout patterns

### Routes and screens

| Route            | Screen                  | Purpose |
| ---------------- | ----------------------- | ------- |
| `/`              | S1 Map of detections    | The map, the stage legend, filters and the matching list. |
| `/detection/:id` | S2 Detection detail     | Source data, delay, recommendation, assumptions, lifecycle log and export for one record. |
| `/compare`       | S3 Before and after     | The same detections handled in arrival order and in Plume's order. |
| `/assumptions`   | S4 Assumptions          | Every assumption with value, unit, evidence label and source. |
| `/limitations`   | S5 Limitations and sources | What the data means, what is simulated, what Plume does not do, credits. |

There is also a print stylesheet for S2 (the printable summary, F26) which has no route of its own.

### Shared shell

- **Header:** 64px high, `--bg-card` with a 1px bottom divider, sticky. Left: a small plume glyph and the "Plume" wordmark (weight 700). Centre: the navigation (Map, Compare, Assumptions, Limitations), with the current page marked by an ink underline and `aria-current="page"`. Right: a "Historical data" status chip that links to S5.
- **Data-status strip:** directly under the header on every screen, `--state-info-bg`. One line: "Historical public data from Carbon Mapper, released about 30 days after observation. Not live." When the backend serves a snapshot because the live fetch failed, a second amber line is added: "Showing the saved snapshot from [time]. The live fetch was not available."
- **Footer:** a quiet row with the credits (Carbon Mapper, basemap provider, UNEP only if used), "Non-commercial prototype for Green Shift Hacks", a link to the repository and a link to Limitations. It also states: "Shared demo: anyone can add entries to this demo data."
- **Page width:** S1 is full width (max 1440px) with the map filling the available height. S2 and S3 are centered at about 1200px. S4 is about 960px. S5 uses a reading column of about 720px.
- **Responsive:** desktop (1024px and up) is the main target. At tablet width (640 to 1023px) columns stack and the map sits above the list. At phone width (under 640px) navigation collapses into a menu button, tables become stacked rows and the S2 sections stack in order. Phone layouts are a Could (F38), but no screen may need sideways page scrolling.

### Screen details

- **S1 Map:** a filter bar (date range, region, sector, instrument) above a two-part workspace. Left, about 65%: the map with the legend, the approximate-location chip and the map attribution. Right, about 35%: the detection list with the same records, each row showing the stage badge, plume ID, observation date and instrument. Selecting a point or a row opens S2.
- **S2 Detection detail:** a header block (plume ID, gas, stage badge, source and fetch time, Simulated tag if any entries are simulated), then the stage stepper and impact chip. Below, two columns on desktop. Left (about 60%): source data, source context (persistence and null detects), and the notification delay. Right (about 40%): the recommendation panel and the assumptions in use. Full width below: the lifecycle log (the four forms and the timeline) and the export card.
- **S3 Before and after:** a title and the Model estimate tag, an assumptions strip, two result cards side by side (Before: arrival order, After: Plume's order) with the same three measures, then a table of the same detections showing each one's place in both runs, then a "How to read this" card.
- **S4 Assumptions:** a table of the three core assumptions, each row with an editable value, unit, evidence label, source reference and a default or user-edited tag, then a legend of the five evidence labels.
- **S5 Limitations:** four groups in a reading column: what the data means, what is simulated, what Plume does not do, what is not yet proven. Then sources and attribution.

## Icons

- **lucide-react**, installed from npm, so no icon host receives a request. Confirm the package and icon names on install. This is a proposal; `architecture.md` lists icons as "to confirm".
- Core set: `MapPin`, `List`, `ListFilter`, `Info`, `TriangleAlert`, `CircleCheck`, `FlaskConical` (hypothesis and simulated), `CircleHelp` (unknown), `User` (expert opinion), `Lightbulb` (reasonable inference), `Calculator` (model estimate), `Clock` (delay), `Database` (cached snapshot), `Download`, `Printer`, `FileJson`, `ArrowLeft`, `ArrowRight`, `ArrowDown`, `RefreshCw`, `Plus`, `X`, `Wind`.
- Sizes: 16px inline, 20px in buttons and notices, 24px in tiles.
- Decorative icons get `aria-hidden="true"`. An icon that carries meaning has a text label next to it or `role="img"` with a label. An icon-only button needs an `aria-label`.
- The stage glyphs (circle, diamond, square, triangle) are small inline SVGs in `src/ui/`, shared by the map icons, the badge, the stepper and the legend, so they cannot drift apart.

## Imagery

- No illustrations and no photographs. The map is the main image.
- The logo is a wordmark with a small plume glyph (a few rising, widening shapes) drawn as an inline SVG. It is a placeholder for the team to replace.
- The basemap should be light and low in color so the markers stand out. The provider is an open decision in `architecture.md`. Whichever is chosen, its attribution control stays visible and its usage terms must allow this project.

## Copy

Interface text must say what is true (see `code-standards.md`, Copy and Claims). Plain verbs, sentence case, no filler. An action keeps the same name from button to toast ("Save follow-up survey" then "Follow-up survey saved").

| Use                                         | Do not use |
| ------------------------------------------- | ---------- |
| Public historical detection                 | Live detection, real-time, alert |
| Indication, not yet confirmed               | Leak (before a crew confirmation with outcome "Confirmed active leak") |
| Observed [date]. Published [date].          | Detected today |
| Notification delay (simulated)              | Notification delay, with no label |
| Approximate location                        | Exact location, leak location |
| Single-observation emission estimate        | Annual emissions, total emissions |
| Not provided                                | 0, N/A, a blank, a guessed value |
| Model estimate                              | Result, outcome, savings |
| Hypothesis, source not attached             | Assumption (unlabeled) |
| Repair recorded. Validation still required. | Leak fixed, problem solved |
| Validated by follow-up survey               | Verified, proven |
| Simulated demo entry                        | Entry (unlabeled) in the demo |
| A methane measurement researcher            | A named expert, unless he has agreed to be named |

Never write: AI confidence, methane avoided or reduced (before Validation), guaranteed savings, proven reduction, exact equipment, or any claim that Plume replaces an operator's existing lifecycle software.

## Accessibility and motion

- Every control has a visible focus state (2px teal ring with a 2px white gap). Focus order follows reading order.
- Map information is also available as the list. The list is not hidden when the map is shown, and a keyboard user can reach every detection from it.
- Stage, evidence labels, simulated status and model estimate are always text. Stage also has a shape.
- Form errors say what is wrong and how to fix it, are linked to the field with `aria-describedby`, and are announced.
- Toasts, loading changes and recalculation results use `aria-live="polite"`. A recalculation announces the new recommendation in words.
- Tables use real `<table>` markup with header cells and `scope`.
- When the screen changes, focus moves to the page heading.
- Motion is limited to the map moving to a selection, a panel opening and the toast. `prefers-reduced-motion` turns all of it off.
- Text contrast 4.5:1, control borders 3:1. Re-check the numbers in this file if any token changes.

## Open design decisions

Do not treat these as settled:

1. **Palette, typeface, wordmark and glyph.** All are proposals. The source documents set no brand.
2. **Fonts and icons from npm.** `architecture.md` lists fonts and icons as "to confirm". If this is accepted, update that table so it lists no font host.
3. **Basemap provider and style.** Needs a light style, usable terms and visible attribution.
4. **Marker shapes in MapLibre.** Requires adding icons to the map. The fallback is colored circles with the text legend and the list.
5. **`BrowserRouter`.** Needs the host to rewrite unknown paths to `index.html`. Confirm with the hosting choice.
6. **Whether any Simulated tag can be removed.** In a shared anonymous demo, no real field work can be recorded, so every lifecycle entry should be simulated. See the open questions in `wireframe.md`.
7. **Currency and units.** Visit cost and value need one currency and display format. The source documents do not set one.
8. **Zimmerle's name.** Use "a methane measurement researcher" until he has agreed to be named (see `green_shift_contacts.md`).
9. **Replaced files.** `plume-ui-context.md` and `plume-wireframes.md` are superseded by this file and `wireframe.md`.
