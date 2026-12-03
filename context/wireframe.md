# Wireframes

Low-fidelity layouts for every Plume screen. They show structure, content and states, not final visuals. Colors, type, radii and component styles are defined in `ui-context.md`, the flow and scope follow `project-overview.md`, the behavior rules follow `architecture.md`, and feature IDs (F1 to F38) follow `featurelist.md`.

**Sample data.** The plume ID `tan20260908t123622c40s4001-A`, the emission estimate (about 1,882 kg/hr, uncertainty about 352 kg/hr), the wind speed (about 3.75 m/s) and the dates come from the Carbon Mapper Product Guide example in `project-overview.md`. Everything else in these wireframes (coordinates, other plume IDs, costs, probabilities, notes) is **invented sample data** for layout only. The real demo uses a detection pulled from the live API (see `mvpdemo.md`). Sample assumption values are hypotheses, not findings.

## Legend

| Mark | Meaning |
| ---- | ------- |
| `[ Button ]` | A button. Primary is ink-filled, others are outlined or quiet. Buttons are rounded rectangles, never pills. |
| `[ text.......... ]` | A text field, textarea or number field |
| `[ Option v ]` | A select (dropdown) |
| `(o)` and `( )` | A selected and an unselected radio option |
| `[x]` and `[ ]` | A checked and an unchecked checkbox |
| `●` `◆` `■` `▲` | Stage glyphs: Indication (circle), Confirmation (diamond), Repair (square), Validation (triangle). Stage is always shown with its text name too. |
| `(◌)` | A dashed ring around a map marker: its lifecycle entries are simulated |
| `{ Indication }` | A stage badge (tinted fill, glyph and stage name) |
| `[Source]` | A value Carbon Mapper (or UNEP) provided. Plain text on a white card. |
| `~Not provided~` | A missing source value: muted italic, dotted underline. Never `0` or blank. |
| `[Model estimate]` | A model output: dashed border, soft grey fill, calculator icon |
| `[//Simulated//]` | A simulated value or entry: diagonal hatch, flask icon |
| `[Hypothesis]` `[Expert opinion]` `[Verified fact]` `[Reasonable inference]` `[Unknown]` | The five evidence labels |
| `<info>` `<warn>` `<error>` `<check>` `<clock>` `<db>` `<calc>` `<flask>` `<download>` `<print>` | Icons (lucide-react) |
| `v` | A dropdown arrow |

## Screen inventory

| ID | Screen | Route | When it is shown |
| -- | ------ | ----- | ---------------- |
| S1 | Map of detections | `/` | First screen. The map, legend, filters and the matching list. |
| S2 | Detection detail | `/detection/:id` | After selecting a point or a list row. Source data, delay, recommendation, assumptions in use, lifecycle log and export for one record. |
| S3 | Before and after | `/compare` | From the navigation. The same ten detections handled in arrival order and in Plume's order. |
| S4 | Assumptions | `/assumptions` | From the navigation, or from the assumptions card on S2. |
| S5 | Limitations and sources | `/limitations` | From the navigation, the status chip, the strip or the footer. |
| P | Phone layouts | n/a | S1, S2 and S3 at phone width (a Could, F38). |

S2 is a long screen with five parts, drawn separately below: S2.1 header and stepper, S2.2 source data and delay, S2.3 recommendation and assumptions, S2.4 lifecycle log, S2.5 export.

The app uses `BrowserRouter`, so every record has a real, linkable URL. There are no dialogs in the MVP. Forms are inline.

## Flow

```text
                      +-----------------------------------------------+
                      |  Shared shell: nav links to S1, S3, S4, S5    |
                      +-----------------------------------------------+

S1 Map  ---- select point or row ---->  S2 Detail
  ^                                       |  S2.1 stage + impact chip
  |                                       |  S2.2 source data, delay
  +------ Back to map (filters kept) -----+  S2.3 recommendation, assumptions
                                          |  S2.4 lifecycle log (4 forms)
                                          |  S2.5 export (JSON, print)
                                          |
                  "Edit all assumptions" -+--> S4 Assumptions
                                                 |
S3 Compare <---- uses the same assumptions ------+
S5 Limitations <---- linked from the chip, strip and footer
```

Lifecycle order on S2 (the record moves forward only through `app/lifecycle`):

```text
● Indication --> ◆ Confirmation --> ■ Repair --> ▲ Validation
 (public data)    crew outcome       repair logged   follow-up survey logged
                                                     (only this entry moves a
                                                      record here)
```

## Shared shell (every screen)

```text
+------------------------------------------------------------------------------------------+
| (plume) Plume      Map | Compare | Assumptions | Limitations             [<clock> Historical data] |
+------------------------------------------------------------------------------------------+
| <info> Historical public data from Carbon Mapper, released about 30 days after observation. Not live. |
| <db> Showing the saved snapshot from 2026-12-03 09:14 UTC. The live fetch was not available.  (amber, only when cached) |
+------------------------------------------------------------------------------------------+
|                                                                                          |
|                                    ...screen content...                                  |
|                                                                                          |
+------------------------------------------------------------------------------------------+
| Carbon Mapper . [basemap provider] . Non-commercial prototype for Green Shift Hacks      |
| Repository . Limitations                                                                 |
| Shared demo: anyone can add entries to this demo data.                                   |
+------------------------------------------------------------------------------------------+
```

- **Header:** sticky, 64px high, white with a 1px bottom divider. Left: a small plume glyph and the "Plume" wordmark. Centre: the navigation (Map, Compare, Assumptions, Limitations). The current page has an ink underline and `aria-current="page"`. Right: a "Historical data" status chip that links to S5.
- **Data-status strip:** directly under the header on every screen, soft blue (info). It is never dismissible, because it carries a data limit (F14, invariant 11). When the backend serves a snapshot, a second amber line is added (F2).
- **Footer:** credits (Carbon Mapper, basemap provider, UNEP only if used), "Non-commercial prototype for Green Shift Hacks", a repository link and a Limitations link. It states that the demo is shared and anyone can add entries (see `architecture.md`, Auth and Access Model).
- **Toast:** an ink pill at the bottom right for about 4 seconds after actions such as "Dispatch decision saved", "Assumptions updated" and "JSON downloaded". It is announced through a polite live region.
- **Page width:** S1 full width (up to 1440px), S2 and S3 about 1200px, S4 about 960px, S5 a 720px reading column.

## S1 Map of detections

The first screen. The map is the hero, with a list of the same records beside it. No illustrations.

```text
+------------------------------------------------------------------------------------------+
|                          (shared header and data-status strip)                           |
+------------------------------------------------------------------------------------------+
| Detections                                                                               |
| Date from [ 2026-08-01 ]  to [ 2026-10-31 ]   Region [ All v ]   Sector [ All v ]        |
| Instrument [ All v ]   [ Clear filters ]                       10 detections shown       |
+------------------------------------------------------------------------------------------+
| +-------------------------------------------------------------+ +----------------------+ |
| | [<info> Approximate locations]                              | | Detections (10)      | |
| |                                                             | | Sorted by: [ Obs. date v ] |
| |        ●                       ◆                            | |----------------------| |
| |                  ●                                          | | { ● Indication }     | |
| |          ▲(◌)            ●                                  | | tan20260908t123622   | |
| |                                      ■(◌)                  | | c40s4001-A           | |
| |     ●             ●                                         | | Observed 2026-09-08  | |
| |                              ●                              | | Tanager              | |
| |                                                             | |----------------------| |
| |                                                             | | { ◆ Confirmation }   | |
| | +- Legend ------------------------+                         | |  [//Simulated//]     | |
| | | ● Indication   ◆ Confirmation   |                         | | gao20260821t...      | |
| | | ■ Repair       ▲ Validation     |                         | | Observed 2026-08-21  | |
| | | (◌) Dashed ring: stage entries  |       [ + ]             | | AVIRIS-3             | |
| | |     are simulated               |       [ - ]             | |----------------------| |
| | +---------------------------------+ [basemap attribution]  | | { ● Indication }     | |
| +-------------------------------------------------------------+ | ... 7 more rows ...  | |
|                                                                 +----------------------+ |
+------------------------------------------------------------------------------------------+
```

**Contents**

- **Filter bar** (F8, Should): date range, region, sector and instrument, a quiet "Clear filters" button and a count of detections shown. The filters update the map and the list together.
- **Map (about 65%)** (F6, F7, F10): one marker per detection, 14px, with a 2px white outline and a shape per stage. A marker whose entries are simulated has a dashed ring. The legend sits over the bottom-left corner and is real text. An "Approximate locations" chip sits at the top-left. The basemap attribution stays visible at the bottom right.
- **List (about 35%)** (F9, Should): the same records. Each row has the stage badge, the plume ID in mono, the observation date, the instrument, and a Simulated tag when any entry is simulated. A row can be reached and opened by keyboard.
- **Hover popover:** a small white card (light shadow, 16px radius) with the plume ID, the stage badge and the observation date.

**Behavior**

- Selecting a marker or a list row goes to S2 (`/detection/:id`). The filters stay set when the user comes back with "Back to map" (the filter state lives in a provider above the router).
- Hovering or focusing a list row highlights its marker, and the reverse.
- Coordinates are handled as longitude then latitude for the map and shown as latitude, longitude in text. A test covers this order (F6).
- If a filter matches nothing, the list says "No detections match these filters." with a "Clear filters" button.
- Source credit and fetch time are visible on every record (F4): in the list row's expanded state and on S2.

### S1 states

- **Loading:** the map area shows a neutral panel with "Loading public detections..." and a spinner. The list shows three skeleton rows. The status strip is already visible.
- **Cached snapshot (F2):** the amber line in the strip appears, and a small `<db> Snapshot` chip appears above the list. The map and list work the same.
- **Live fetch failed and no snapshot:** an error notice in place of the map: "We couldn't load public detections. Check your connection, or try again later." with a "Try again" button. If the UNEP fallback (F5) is in use, a warning notice says so and names UNEP as the source.
- **No detections in the data:** "No detections are stored yet." with a note for the team about the seed script (F29). Shown in development only.

## S2 Detection detail

One record from top to bottom. It is the main screen of the app. It is drawn in five parts, in page order.

### S2.1 Header, stage stepper and impact chip

```text
+------------------------------------------------------------------------------------------+
|                          (shared header and data-status strip)                           |
+------------------------------------------------------------------------------------------+
| [ <- Back to map ]                                                                       |
|                                                                                          |
| tan20260908t123622c40s4001-A                         { ● Indication }  [//Simulated//]   |
| Methane . Tanager . Observed 2026-09-08 12:36 UTC                                        |
| Carbon Mapper, plume ID tan20260908t123622c40s4001-A, fetched 2026-12-03 09:14 UTC       |
|                                                                                          |
|  ● Indication ------ ◆ Confirmation ------ ■ Repair ------ ▲ Validation                 |
|  (ring: current)     (outlined)            (outlined)      (outlined)                    |
|  Current stage: Indication. Not yet confirmed.                                           |
|                                                                                          |
|  [Counts toward impact estimate: No]                                                     |
+------------------------------------------------------------------------------------------+
```

- The ID, the gas, the stage badge, the source, the original plume ID and the fetch time are always shown (F4, F7). The Simulated tag appears only if some entries are simulated (F24).
- **Stage stepper:** four connected nodes, each with its glyph and name. Completed stages are filled, the current stage has a 2px ring, future stages are outlined. The one-line status under it is in words, for example "Current stage: Repair. Validation still required."
- **Impact chip:** "Counts toward impact estimate: No", or "Yes (simulated)". It is read from the backend and never computed in the browser (invariant 7).
- The word "leak" is not used for a record until a confirmation entry with the outcome "Confirmed active leak" exists (invariant 3).

### S2.2 Source data, source context and notification delay (left column, about 60%)

```text
+- Source data ------------------------------------------------------+
| Plume ID            tan20260908t123622c40s4001-A          (mono)    |
| Gas                 Methane                                         |
| Coordinates         31.9142, -102.0871  (sample)          (mono)    |
|                     [<info> Approximate location. It does not       |
|                      identify the exact leaking component.]         |
| Observed            2026-09-08 12:36 UTC                  (mono)    |
| Published           2026-10-08                            (mono)    |
| Instrument          Tanager (satellite)                             |
| Sector              ~Not provided~                                  |
| Wind speed          3.75 m/s                                        |
| Wind direction      ~Not provided~                                  |
|                                                                     |
| Emission estimate   1,882 kg/hr  +/- 352 kg/hr                      |
| [<info> Single observation. This is an estimate from one overpass. |
|  It is not a total, and it is not an annual figure.]                |
|                                                                     |
| Source: Carbon Mapper. Fetched 2026-12-03 09:14 UTC.                |
+---------------------------------------------------------------------+

+- Source context (F3) ----------------------------------------------+
| Persistence         ~Not provided~                                  |
| Positive detects    ~Not provided~                                  |
| Null detects        ~Not provided~                                  |
| What these mean: persistence is plumes detected divided by          |
| unobscured overpasses. A null detect is a good-conditions           |
| overpass with no detection.                                         |
|                                                                     |
| Source: Carbon Mapper. Fetched 2026-12-03 09:14 UTC.                |
+---------------------------------------------------------------------+

+- Notification delay ------------------------------- [//Simulated//] -+
| Delay between observation and notification                          |
| [ 14 ] days                                                         |
| Observed 2026-09-08  ->  Notified (simulated) 2026-09-22            |
| [<clock> Public data is released about 30 days after observation.   |
|  This setting simulates when an operator would have been told.]     |
| [ Save delay ]   Quiet: [ Reset to default ]                        |
+---------------------------------------------------------------------+
```

- Fields follow F11. A field the source did not provide uses the `MissingValue` component: "Not provided" in muted italic with a dotted underline and the tooltip text "The source did not provide this value" (F12). No zero, default or invented value ever appears.
- A concentration measurement, if the source gives one, is shown as a separate field and never converted into an emission rate (invariant 4).
- The emission estimate is always followed by the single-observation note (F13, invariant 5).
- The delay is set by the user (F14). Changing and saving it re-runs triage and updates S2.3. The toast reads "Notification delay updated". The delay is always tagged Simulated, and the helper line always states the 30-day release timing.
- Each card that shows source data ends with the source line "Source: Carbon Mapper. Fetched [time]."

### S2.3 Recommendation and assumptions in use (right column, about 40%)

```text
+- Recommendation -------------------------------- [Model estimate] -+
| (dashed border, soft grey fill)                                     |
|                                                                     |
|   ->  Investigate now                                               |
|       (ink fill, white text, arrow-right icon)                      |
|                                                                     |
| Inputs used                                                         |
|  - Notification delay: 14 days (simulated)                          |
|  - Emission estimate: 1,882 kg/hr, single observation               |
|  - Uncertainty: 352 kg/hr                                           |
|  - Persistence: not provided                                        |
|                                                                     |
| Rules that fired (sample rules)                                     |
|  - Expected value of a visit is above zero under these assumptions  |
|  - Delay is within the window the assumptions treat as likely active|
|                                                                     |
| Unknowns                                                            |
|  - Whether the source emits regularly (persistence not provided)    |
|  - Whether the plume is still active today                          |
|  - Whether the detection is a false positive                        |
|                                                                     |
| Expected value of one visit: 900                                    |
|   = 30% x 8,000 (value of finding an active leak) - 1,500 (visit)   |
|                                                                     |
| This is a model estimate, not a measured result.                    |
+---------------------------------------------------------------------+

+- Assumptions in use ---------------------------------------------- +
| Field visit cost         [ 1,500 ] $        [Hypothesis]            |
| Chance still active      [ 30 ] %           [Hypothesis]            |
|   after the delay                                                   |
| Value of finding an      [ 8,000 ] $        [Hypothesis]            |
|   active leak                                                       |
|                                                                     |
| [ Recalculate ]    Quiet: [ Edit all assumptions ] [ Reset to default ] |
| Hypothesis, source not attached.                                    |
+---------------------------------------------------------------------+
```

- The three recommendations are never colored (see `ui-context.md`). Each is a large text label with an icon, not a button:
  - **Investigate now:** arrow-right icon, ink fill, white text.
  - **Re-survey first:** refresh icon, white fill, ink text, 2px ink border.
  - **Deprioritize:** arrow-down icon, soft grey fill, ink text.
- Below the result are three plain lists: inputs used, rules that fired, unknowns (F16). There is no confidence number, bar or gauge.
- The expected-value line shows its arithmetic, is tagged Model estimate and lists its assumptions (F17, invariant 6).
- Editing an assumption here and pressing "Recalculate" calls the triage endpoint. The recommendation, the rules and the estimate update, and a polite live region announces the new recommendation in words, for example "Recommendation changed to Re-survey first." The toast reads "Assumptions updated" (F15).
- "Edit all assumptions" goes to S4. The assumption values in the wireframe are sample hypotheses.
- If an input needed by a rule is missing, the rule is listed under Unknowns instead of being guessed (F36 tests this).

**Sample recalculation.** If the chance still active is changed from 30% to 15%, the sample expected value becomes 0.15 x 8,000 - 1,500 = -300, and the recommendation changes (for example to Re-survey first). The panel then reads:

```text
|   (refresh)  Re-survey first                                        |
| Rules that fired (sample rules)                                     |
|  - Expected value of a visit is below zero under these assumptions  |
|  - Delay is long and persistence is not provided                    |
| Expected value of one visit: -300                                   |
```

### S2.4 Lifecycle log (full width)

Four inline forms, one per stage, then the timeline. Each form says what saving will do. A stage's form is available only when the earlier stage's entry exists, and a disabled button always has its reason written next to it. All entries made in the shared demo are saved as simulated (see Open questions).

```text
+- Lifecycle log ---------------------------------------------------- [//Simulated//] -+
| All entries in this demo are simulated. Nothing here is a real field result.          |
|                                                                                      |
| 1. Dispatch decision                                                                 |
|    Was a crew sent?   (o) Yes   ( ) No                                               |
|    Date               [ 2026-09-24 ]                                                 |
|    Inspection method  [ Optical gas imaging v ]  (also: Handheld detector, Other)    |
|    Notes              [ ................................................. ]         |
|    Saving records the decision. It does not confirm a leak.                          |
|    [ Save dispatch decision ]                                                        |
|                                                                                      |
| 2. Confirmation result                                                               |
|    Outcome  ( ) Confirmed active leak                                                |
|             ( ) Not active at the time of the visit                                  |
|             ( ) False positive                                                       |
|             ( ) Unable to determine                                                  |
|    Date     [ 2026-09-24 ]     Notes [ ......................... ]                  |
|    Saving moves the record to Confirmation. "Not active" leaves it unresolved        |
|    and counts for nothing.                                                           |
|    [ Save confirmation ]                                                             |
|                                                                                      |
| 3. Repair                                                                            |
|    What was repaired  [ ........................................ ]                  |
|    Date               [ 2026-09-30 ]                                                 |
|    Complexity         (o) Simple   ( ) Complex                                       |
|    Saving moves the record to Repair. Validation is still required.                  |
|    [ Save repair ]                                                                   |
|    (Disabled until a confirmation of "Confirmed active leak" exists:                 |
|     "Confirm an active leak to log a repair.")                                       |
|                                                                                      |
| 4. Follow-up survey (validation)                                                     |
|    Result  ( ) No emission found after the repair                                    |
|            ( ) Emission still present                                                |
|            ( ) Unable to determine                                                   |
|    Date    [ ............ ]                                                         |
|    Only this entry moves the record to Validation. A repair alone never does.        |
|    [ Save follow-up survey ]  <- disabled: "Add a follow-up survey date to continue" |
+--------------------------------------------------------------------------------------+
```

- Forms follow F19 (dispatch), F20 (confirmation), F21 (repair) and F22 (validation). The validation rule is enforced by the backend (`app/lifecycle`), and the disabled state in the browser only explains it.
- Form errors say what is wrong and how to fix it, are linked to the field with `aria-describedby` and are announced.
- After saving, the stage stepper, the impact chip and the timeline update, and a toast reads, for example, "Dispatch decision saved". A saved entry keeps its name: "Save follow-up survey" then "Follow-up survey saved".
- The survey result options above are a proposal. See Open questions for which result counts toward impact.

**Timeline (F23, Should)**

```text
+- Timeline --------------------------------------------------------------------------+
|  ● 2026-09-08  Indication                                                           |
|  |   Observed by Tanager. Published 2026-10-08. Source: Carbon Mapper.              |
|  |                                                                                  |
|  ◆ 2026-09-24  Confirmation                                      [//Simulated//]    |
|  |   Crew sent: yes. Method: optical gas imaging.                                   |
|  |   Outcome: Confirmed active leak.                                                |
|  |                                                                                  |
|  ■ 2026-09-30  Repair                                            [//Simulated//]    |
|  |   Repair recorded: replaced a valve seal. Complexity: simple.                    |
|  |   Validation still required.                                                     |
|  |                                                                                  |
|  ▲ (not yet)   Validation                                                           |
|      No follow-up survey entry.                                                     |
+-------------------------------------------------------------------------------------+
```

- Items are in time order, newest at the bottom. Each has a rail with the stage glyph, the date, the stage, the outcome in words, the details and a Simulated tag when the entry is simulated (F24).
- If F23 is cut, a plain list of entries with the same fields is used.

**Variant: crew finds nothing active**

```text
|  ◆ 2026-09-24  Confirmation                                      [//Simulated//]    |
|      Crew sent: yes. Outcome: Not active at the time of the visit.                  |
|      The record stays unresolved. No reduction is counted.                          |
```

**Variant: validated record**

```text
|  ▲ 2026-10-14  Validation                                        [//Simulated//]    |
|      Follow-up survey: no emission found after the repair.                          |
|      Validated by follow-up survey. Counts toward impact estimate: Yes (simulated). |
```

### S2.5 Export (full width, at the bottom)

```text
+- Export this record ---------------------------------------------------------------+
| Includes: source data and attribution, assumptions with evidence labels,           |
| recommendation and reasoning, decisions, every lifecycle entry, simulated flags    |
| and the current stage.                                                             |
|                                                                                    |
| [ <download> Download JSON ]    [ <print> Print summary ]                          |
|                                                                                    |
| The export names Carbon Mapper as the source and marks simulated entries.          |
| It is designed to attach to a maintenance or workflow system you already use.      |
+------------------------------------------------------------------------------------+
```

- "Download JSON" (F25, Must) downloads the full record and shows the toast "JSON downloaded". It must open correctly outside the app.
- "Print summary" (F26, Should) opens the browser print dialog using a print stylesheet for S2. The printed page hides the navigation, the forms and the buttons, and keeps the source credit, the simulated labels and the model-estimate label. It has no route of its own.

## S3 Before and after

Shows how a different order of decisions changes visits and cost under stated assumptions. It does not claim real methane reductions.

```text
+------------------------------------------------------------------------------------------+
|                          (shared header and data-status strip)                           |
+------------------------------------------------------------------------------------------+
| Before and after                                                  [Model estimate]       |
| The same ten public detections, handled two ways. Field results are simulated.           |
|                                                                                          |
| +- Assumptions used --------------------------------------------------------------+     |
| | Field visit cost: 1,500 $ [Hypothesis]   Chance still active: 30% [Hypothesis]  |     |
| | Value of finding an active leak: 8,000 $ [Hypothesis]    [ Edit assumptions ]   |     |
| +-----------------------------------------------------------------------------------+     |
|                                                                                          |
| +- Before: arrival order -----------------+  +- After: Plume's order ----------------+   |
| | Investigate every detection in the order |  | Same detections, in Plume's order,    |   |
| | it arrives.                              |  | skipping or deferring those flagged   |   |
| |                                          |  | unlikely to still be active.          |   |
| | Visits                       10          |  | Visits                        6       |   |
| | Total simulated cost         15,000 $    |  | Total simulated cost          9,000 $ |   |
| | Active emissions found       3.1         |  | Active emissions found        2.7     |   |
| | Cost per active emission     4,839 $     |  | Cost per active emission      3,333 $ |   |
| | [Model estimate] [//Simulated//]         |  | [Model estimate] [//Simulated//]      |   |
| +------------------------------------------+  +---------------------------------------+   |
|                                                                                          |
| +- The same detections in both runs ----------------------------------------------+     |
| | Arrival  Plume ID (sample)     Plume's order  Recommendation       Delay (sim.)  |     |
| |    1     tan20260908...-A           1         Investigate now        14 days     |     |
| |    2     gao20260821...-B           5         Re-survey first        14 days     |     |
| |    3     tan20260915...-C           2         Investigate now        14 days     |     |
| |    4     tan20260822...-D          (deferred) Deprioritize           14 days     |     |
| |   ...    ... six more rows ...                                                   |     |
| +-----------------------------------------------------------------------------------+     |
|                                                                                          |
| +- How to read this --------------------------------------------------------------+     |
| | This compares decision order, not real methane. Numbers come from the stated     |     |
| | assumptions and simulated field results. Change an assumption and the numbers    |     |
| | change. No tonnes avoided are claimed.                                           |     |
| +-----------------------------------------------------------------------------------+     |
+------------------------------------------------------------------------------------------+
```

**Behavior (F27)**

- Both runs use the same set of about ten real detections. All numbers in the wireframe are invented sample numbers, computed by the backend in the real app.
- Both result cards show the same three measures (visits, cost, active emissions found), plus cost per active emission. Each card is tagged Model estimate and Simulated.
- The comparison table is a real `<table>` with header cells. Each row links to the detection's S2 page. On phones it becomes a stack of labeled rows.
- Editing an assumption (inline on this screen, or through S4) re-runs the comparison, and a polite live region announces that the results changed. This shows the model is not hard-coded.
- The "After" run may find fewer active emissions in total. The screen shows that openly, because the claim is about cost per active emission, not about finding more.

## S4 Assumptions

Every assumption in one table, with value, unit, evidence label and source reference.

```text
+------------------------------------------------------------------------------------------+
|                          (shared header and data-status strip)                           |
+------------------------------------------------------------------------------------------+
| Assumptions                                                                              |
| These values drive the recommendation and the before-and-after comparison. They are      |
| hypotheses until a source is attached.                                                   |
|                                                                                          |
| +----------------------------------------------------------------------------------------+
| | Assumption               Value        Unit   Evidence label   Source          Set by   |
| |----------------------------------------------------------------------------------------|
| | Field visit cost         [ 1,500 ]    $      [Hypothesis]     None attached   Default  |
| | Chance an emission is    [ 30 ]       %      [Hypothesis]     None attached   Default  |
| | still active after the                                                                 |
| | delay                                                                                  |
| | Value of finding an      [ 8,000 ]    $      [Hypothesis]     None attached   Default  |
| | active leak                                                                            |
| +----------------------------------------------------------------------------------------+
|   [ Save assumptions ]   Quiet: [ Reset to default ]                                     |
|                                                                                          |
| +- Evidence labels ----------------------------------------------------------------+    |
| | [Verified fact]         Checked against its original source.                      |    |
| | [Expert opinion]        Stated by an expert. Not independently checked.           |    |
| | [Reasonable inference]  Drawn from evidence by the team.                          |    |
| | [Hypothesis]            A starting guess. No source attached yet.                 |    |
| | [Unknown]               Not known. Not yet researched.                            |    |
| +-----------------------------------------------------------------------------------+    |
+------------------------------------------------------------------------------------------+
```

**Behavior (F15)**

- Each value is a number field with a fixed unit suffix (for example "%" or "$"), read by screen readers through `aria-describedby`. Invalid input gets a red border, an icon and a message in words.
- A row edited by the user shows "User-edited" instead of "Default". A default value with no source stays labeled Hypothesis (invariant 6).
- Saving updates every recommendation, estimate and the comparison. The toast reads "Assumptions updated".
- Evidence labels share one neutral style, so no label looks more certain because of its color. Hypothesis and Unknown use a dashed border.
- Currency and units are an open decision (see Open questions). The sample uses `$`.
- Published sources for these values are still to be found. When a source is attached, the label and source reference change.

## S5 Limitations and sources

A reading column. It is the page that makes the honesty of the project visible (F30).

```text
+------------------------------------------------------------------------------------------+
|                          (shared header and data-status strip)                           |
+------------------------------------------------------------------------------------------+
|                        +----------------------------------------+                        |
|                        | Limitations and data sources           |                        |
|                        |                                        |                        |
|                        | What the data means                    |                        |
|                        |  - Public data is released about 30    |                        |
|                        |    days after acquisition. Plume       |                        |
|                        |    replays past detections. It cannot  |                        |
|                        |    triage live alerts.                 |                        |
|                        |  - Locations are approximate and do    |                        |
|                        |    not identify the exact component.   |                        |
|                        |  - The data covers large emitters.     |                        |
|                        |    Small leaks are not visible.        |                        |
|                        |                                        |                        |
|                        | What is simulated                      |                        |
|                        |  - The notification delay              |                        |
|                        |  - Crew visits, repairs and follow-up  |                        |
|                        |    surveys                             |                        |
|                        |  - Default assumptions (hypotheses)    |                        |
|                        |                                        |                        |
|                        | What Plume does not do                 |                        |
|                        |  - It does not detect methane or       |                        |
|                        |    recompute emission rates.           |                        |
|                        |  - It does not dispatch crews or       |                        |
|                        |    replace maintenance systems.        |                        |
|                        |  - It never declares a leak confirmed. |                        |
|                        |                                        |                        |
|                        | What is not yet proven                 |                        |
|                        |  - That operators lack tools for this  |                        |
|                        |    decision                            |                        |
|                        |  - Willingness to pay, or that AI is   |                        |
|                        |    needed                              |                        |
|                        |  - That the expert feedback applies to |                        |
|                        |    smaller operators or other sectors  |                        |
|                        |                                        |                        |
|                        | Sources and credits                    |                        |
|                        |  - Carbon Mapper open data             |                        |
|                        |  - [basemap provider]                  |                        |
|                        |  - UNEP IMEO (only if used)            |                        |
|                        |  Non-commercial prototype.             |                        |
|                        +----------------------------------------+                        |
+------------------------------------------------------------------------------------------+
```

**Contents**

- Four groups, in the order above, then sources and credits. The list of limitations follows `project-overview.md` (30-day delay, simulated delay, simulated steps, approximate locations, detection limits, hypothesis assumptions, expert feedback scope, existing lifecycle software, unproven need).
- It also states that Plume is a prototype for the decision step and the exportable record, and does not replace the lifecycle software many operators already have.
- It states that the demo is shared, that anyone can add entries, and that a reset restores the demo data.
- The reading column is about 720px and lines stay under 80 characters.
- Where an expert is mentioned, the text says "a methane measurement researcher" unless he has agreed to be named.

## States and errors on S2, S3 and S4

| Where | State | What the user sees |
| ----- | ----- | ------------------ |
| S2 | Record not found | An error notice: "We couldn't find this detection." with a "Back to map" button. |
| S2 | Detail is loading | Skeleton cards for the left and right columns. The header shows the ID from the URL. |
| S2 | Triage request fails | In the recommendation card: an error notice, "We couldn't calculate a recommendation." with a "Try again" button. No recommendation is shown from memory. |
| S2 | Entry save fails | An error notice above the form, with the entered values kept, and a "Save again" button. |
| S2 | Entry blocked by a rule | An inline message, for example "A follow-up survey date is needed before this record can be validated." The stage does not change. |
| S2 | Missing input to a rule | The rule is listed under Unknowns. The recommendation text says which input was missing. |
| S3 | Fewer than the set number of detections available | A warning notice: "Only N detections are available, so this comparison is smaller than planned." |
| S3, S4 | Assumption value invalid | A red field border, an icon and a message in words. Saving is disabled with the reason written next to the button. |
| All | Snapshot in use | The amber line in the data-status strip. |
| All | Backend not reachable | An error notice in the page: "We couldn't reach the Plume server. Try again in a moment." |

## P Phone layouts

Phone width (about 390px). This is a Could (F38), but no screen may need sideways page scrolling. Navigation collapses into a menu button. Tables become stacks of labeled rows. S2 sections stack in order: header and stepper, source data, source context, delay, recommendation, assumptions, lifecycle log, export.

### S1 Map of detections

```text
+------------------------------------------+
| (plume) Plume                   [ Menu ] |
+------------------------------------------+
| <info> Historical public data from Carbon|
| Mapper. Not live.                        |
+------------------------------------------+
| [ Filters (2) v ]        10 detections   |
+------------------------------------------+
| +--------------------------------------+ |
| | [<info> Approximate locations]       | |
| |      ●        ◆                      | |
| |   ▲(◌)     ●        ■(◌)             | |
| |  [ Legend v ]            [ + ][ - ]  | |
| +--------------------------------------+ |
|                                          |
| Detections (10)                          |
| +--------------------------------------+ |
| | { ● Indication }                     | |
| | tan20260908t123622c40s4001-A         | |
| | Observed 2026-09-08 . Tanager        | |
| +--------------------------------------+ |
| | { ◆ Confirmation } [//Simulated//]   | |
| | gao20260821t...                      | |
| | Observed 2026-08-21 . AVIRIS-3       | |
| +--------------------------------------+ |
| | ... more rows ...                    | |
+------------------------------------------+
```

- The filters collapse into one "Filters" button that opens an inline panel. The map sits above the list. The legend is a collapsible card so the map stays visible, but it is still real text.

### S2 Detection detail

```text
+------------------------------------------+
| (plume) Plume                   [ Menu ] |
+------------------------------------------+
| [ <- Back to map ]                       |
| tan20260908t123622c40s4001-A             |
| { ● Indication }  [//Simulated//]        |
| Carbon Mapper, fetched 2026-12-03 09:14  |
|                                          |
| ● Indication  ◆ Confirm.  ■ Repair  ▲ Valid. |
| Current stage: Indication. Not yet       |
| confirmed.                               |
| [Counts toward impact estimate: No]      |
|                                          |
| +- Source data ------------------------+ |
| | Observed    2026-09-08 12:36 UTC     | |
| | Instrument  Tanager                  | |
| | Sector      ~Not provided~           | |
| | Wind speed  3.75 m/s                 | |
| | Emission    1,882 +/- 352 kg/hr      | |
| |   Single observation. Not a total.   | |
| +--------------------------------------+ |
| +- Source context ---------------------+ |
| | Persistence ~Not provided~           | |
| +--------------------------------------+ |
| +- Notification delay [//Simulated//] -+ |
| | [ 14 ] days                          | |
| +--------------------------------------+ |
| +- Recommendation [Model estimate] ----+ |
| | ->  Investigate now                  | |
| | Inputs . Rules fired . Unknowns      | |
| +--------------------------------------+ |
| +- Assumptions in use -----------------+ |
| | Visit cost 1,500 $  [Hypothesis]     | |
| | ...                                  | |
| +--------------------------------------+ |
| +- Lifecycle log ----------------------+ |
| | 1 Dispatch decision      [ Open v ]  | |
| | 2 Confirmation result    [ Open v ]  | |
| | 3 Repair                 [ Open v ]  | |
| | 4 Follow-up survey       [ Open v ]  | |
| +--------------------------------------+ |
| +- Timeline ---------------------------+ |
| | ● 2026-09-08 Indication              | |
| | ◆ 2026-09-24 Confirmation [//Sim.//] | |
| +--------------------------------------+ |
| [ Download JSON ]                        |
| [ Print summary ]                        |
+------------------------------------------+
```

- The four forms are shown one at a time as expandable sections (`<details>`), so the page stays short. Buttons go full width. The stage stepper keeps all four glyphs and uses short text names, and the full status line sits below it.

### S3 Before and after

```text
+------------------------------------------+
| (plume) Plume                   [ Menu ] |
+------------------------------------------+
| Before and after        [Model estimate] |
| +- Assumptions used -------------------+ |
| | Visit cost 1,500 $ [Hypothesis] ...  | |
| +--------------------------------------+ |
| +- Before: arrival order --------------+ |
| | Visits                      10       | |
| | Total simulated cost        15,000 $ | |
| | Active emissions found      3.1      | |
| +--------------------------------------+ |
| +- After: Plume's order ---------------+ |
| | Visits                      6        | |
| | Total simulated cost        9,000 $  | |
| | Active emissions found      2.7      | |
| +--------------------------------------+ |
| Detections                               |
| +--------------------------------------+ |
| | Arrival 1 . Plume's order 1          | |
| | tan20260908...-A                     | |
| | Investigate now . Delay 14 days (sim)| |
| +--------------------------------------+ |
| | ... more rows ...                    | |
+------------------------------------------+
```

S4 and S5 stack in the same way. In the S4 table each assumption becomes a card with its value, unit, evidence label, source and "Set by" tag.

## Shared behavior and accessibility

- The header, the data-status strip and the footer are on every screen. The current page is marked with `aria-current="page"`.
- Nothing is written to local storage, session storage, IndexedDB or cookies. Only transient UI state (selected point, filters, open panels) is kept in the browser. Detections, assumptions and lifecycle data come from the backend.
- When the screen changes, focus moves to the page heading. Toasts, loading changes and recalculation results use a polite live region, and a recalculation announces the new recommendation in words.
- Every control is a real `<button>`, `<a>`, `<label>`, `<input>`, `<select>`, `<table>` or `<details>`. Icon-only buttons have an `aria-label`. Decorative icons are `aria-hidden`.
- Stage, evidence label, simulated status and model estimate are always text. Stage also has a marker shape (circle, diamond, square, triangle), so it is readable without color (F7, F37).
- Map information is also in the list. The list stays visible beside the map, and a keyboard user can reach every detection from it.
- Disabled buttons never have an unexplained state. The reason is written next to the button.
- Text contrast is 4.5:1 and control borders 3:1. Every control shows a focus ring (2px teal with a 2px white gap).
- Motion is limited to the map moving to a selection, a panel opening and the toast. All of it stops when the user prefers reduced motion.
- **Copy rules (from `ui-context.md`):** say "Indication, not yet confirmed" and not "leak" before a confirmation; "Not provided" and not "0" or "N/A"; "Single-observation emission estimate" and not "annual emissions"; "Model estimate" and not "result" or "savings"; "Repair recorded. Validation still required." and not "Leak fixed". Never write "AI confidence", "methane avoided" before Validation, "guaranteed savings", "proven reduction" or "exact equipment".

## Feature coverage by screen

| Screen | Features |
| ------ | -------- |
| S1 | F1, F2, F4, F5, F6, F7, F8, F9, F10, F24 |
| S2 | F3, F4, F7, F10 to F17, F18 (if built), F19 to F26 |
| S3 | F24, F27 |
| S4 | F15 |
| S5 | F30 |
| No screen | F28 (worked example data), F29 (seed script), F31 to F36 |
| All | F37, F38 |

## Open questions

These come from the open design decisions in `ui-context.md` and gaps found while drawing the screens. Do not treat them as settled.

1. **Is every lifecycle entry simulated?** In a shared, anonymous demo no real field work can be recorded, so the wireframes save every entry as simulated and show no toggle. Confirm this, or add a "simulated" field to each form.
2. **Which survey result counts toward impact?** The wireframes let any survey entry move a record to Validation (as the overview says) but show "Counts toward impact estimate: Yes (simulated)" only when the result is "No emission found after the repair". Confirm this and the survey result options.
3. **The rule set behind the three recommendations.** The sample rules and thresholds on S2.3 are illustrative. The real rules live in `app/triage` and must be written and tested (F16, F36).
4. **Currency and units.** The sample uses `$`. Choose one currency and display format.
5. **Detection list sorting and the size of the comparison set.** The wireframes sort by observation date and use ten detections. Confirm after the first real API call.
6. **Map interaction.** Selecting a marker goes straight to S2. If a quick preview is wanted before leaving the map, add a popover with an "Open detail" link.
7. **Basemap provider, marker shapes in MapLibre and fonts and icons from npm.** See the open decisions in `ui-context.md`. The fallback for marker shapes is colored circles with the text legend and the list.
8. **Naming the expert.** Use "a methane measurement researcher" until he agrees to be named.
