# Feature List

Every Plume feature, with its priority, the screen it appears on and a check for when it is done. Scope follows `project-overview.md`. Update the Status column as work is finished, and keep `progress-tracker.md` in step.

**Screens** (from the routes in `architecture.md`; there is no separate wireframe file yet)

- **S1** Map of detections (`/`)
- **S2** Detection detail, recommendation, lifecycle log and export (`/detection/:id`)
- **S3** Before-and-after comparison (`/compare`)
- **S4** Assumptions (`/assumptions`)
- **S5** Limitations and data sources (`/limitations`)

**Priority**

- **Must** — needed for the core flow, the honesty of the data, or the hackathon submission. Together these are the minimum demo.
- **Should** — makes the demo noticeably stronger. Build after the Musts.
- **Could** — nice to have. Only if time is left.

**Status:** Not started, In progress, Done. Updated Dec 6, 2026 based on the implementation under `feature/reliable-methane-lifecycle`.

## Implementation status update

### Implemented

- Four workflow screens/routes: `/`, `/confirmation`, `/repair`, `/validation`.
- Public Carbon Mapper proxy and multi-source investigation for NASA EMIT, UNEP MARS and Carbon Mapper historical data.
- Lifecycle record, stage guards, completed/current/blocked workflow navigation and server synchronization.
- Field confirmation outcome and progression to Repair only after `Confirmed active leak`.
- Repair record, deferral, safety acknowledgement, post-repair values and maintenance review fields.
- Deterministic impact calculations and server-only AI repair guidance.
- Validation, compatible-unit/mismatch rules, satellite follow-up and reviewer sign-off.
- JSON validation report export.
- Responsive layout and scroll behavior for the lifecycle screens.
- Server-side geocoding proxy.

### Partial

- Data ingest and source attribution.
- Lifecycle persistence: `.data/lifecycle` exists; SQLite/snapshot/seed/reset are not complete.
- Validation export: implemented for some evidence, but not yet unified with every lifecycle record.
- Missing-value handling: implemented in some panels, but not systematically across the app.

### Not implemented

- The original rule-based triage recommendation and editable assumptions/`/assumptions` screen.
- `/compare` before-and-after demonstration.
- `/limitations` page.
- Printable summary.
- Complete seed/reset snapshot.
- UNEP CSV fallback and cached-snapshot warning.
- Automated lifecycle, ingest, triage and export test suite.
- Hosted URL, demo video and final Devpost page.

## A. Data ingest

| ID  | Feature                                      | Priority | Screen | Done when                                                                                                                                                             | Status      |
| --- | -------------------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F1  | Fetch public detections from Carbon Mapper   | Must     | S1     | The backend fetches real methane plume records through the Carbon Mapper API and maps them to the internal detection model. Missing source fields are stored as null. | Not started |
| F2  | Cached snapshot                              | Must     | S1     | Fetched records are stored in SQLite. If the live fetch fails, the app serves the snapshot and says so on screen.                                                     | Not started |
| F3  | Source context: persistence and null detects | Should   | S2     | Where the source provides them, the detail panel shows persistence, positive detects and null detects for the source. Missing values show "not provided".             | Not started |
| F4  | Source credit and fetch time on every record | Must     | S1, S2 | Every detection shows its data source, original plume ID and fetch time. Carbon Mapper is credited on the project page and in exports.                                | Not started |
| F5  | UNEP CSV fallback                            | Could    | S1     | If the Carbon Mapper API is unusable, records can be loaded from the UNEP Eye on Methane CSV, after its license is checked.                                           | Not started |

## B. Map

| ID  | Feature                       | Priority | Screen | Done when                                                                                                                                    | Status      |
| --- | ----------------------------- | -------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F6  | Map with detection points     | Must     | S1     | Real detections appear as points on a map. Clicking a point opens its detail. Longitude and latitude are in the correct order.               | Not started |
| F7  | Stage colors with text labels | Must     | S1, S2 | Points are colored by lifecycle stage, and the legend and detail panel give each stage a text label, so stage is never shown by color alone. | Not started |
| F8  | Filters                       | Should   | S1     | The user can filter by date range, region, sector and instrument, and the map and list update.                                               | Not started |
| F9  | List view of detections       | Should   | S1     | A list shows the same detections as the map and opens the same detail, so the information is reachable without the map.                      | Not started |
| F10 | Approximate-location note     | Must     | S1, S2 | A visible note says locations are approximate and do not identify the exact leaking component.                                               | Not started |

## C. Detection detail

| ID  | Feature                         | Priority | Screen | Done when                                                                                                                                                                   | Status      |
| --- | ------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F11 | Detail panel with source fields | Must     | S2     | The panel shows plume ID, coordinates, observation time, instrument, sector, emission estimate and uncertainty, and wind speed and direction, as provided by the source.    | Not started |
| F12 | "Not provided" display          | Must     | S2     | Any field the source did not provide shows "not provided". No zero, default or invented value appears.                                                                      | Not started |
| F13 | Single-observation label        | Must     | S2     | The emission rate is labeled as an estimate from a single observation and is never shown as a total or annual figure.                                                       | Not started |
| F14 | Simulated notification delay    | Must     | S2     | The user can set the delay between observation and notification. It is labeled simulated, and the page states that public data is released about 30 days after acquisition. | Not started |

## D. Triage

| ID  | Feature                                   | Priority | Screen | Done when                                                                                                                                                                                                                                     | Status      |
| --- | ----------------------------------------- | -------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F15 | Editable assumptions with evidence labels | Must     | S2, S4 | Each assumption (field visit cost, chance an emission is still active after the delay, value of finding a leak) has a value, a unit and an evidence label. Defaults without a source are labeled hypotheses. Changing one updates the result. | Not started |
| F16 | Rule-based recommendation                 | Must     | S2     | Each detection gets one of Investigate now, Re-survey first or Deprioritize, with the inputs, the rules that fired and a list of unknowns shown. No confidence score is invented.                                                             | Not started |
| F17 | Expected-value estimate                   | Must     | S2     | The estimate compares investigation cost to the value of finding an active leak, is labeled "model estimate", and lists its assumptions.                                                                                                      | Not started |
| F18 | Plain-language explanation                | Could    | S2     | If built, a short explanation of the record is generated. It never sets a stage, a recommendation, a confidence value or an estimate.                                                                                                         | Not started |

## E. Lifecycle log

| ID  | Feature                   | Priority | Screen     | Done when                                                                                                                                             | Status      |
| --- | ------------------------- | -------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F19 | Dispatch decision entry   | Must     | S2         | The user records whether a crew was sent, with date, inspection method and notes.                                                                     | Not started |
| F20 | Confirmation entry        | Must     | S2         | The user records confirmed active leak, not active at the time of the visit, false positive or unable to determine. The record moves to Confirmation. | Done        |
| F21 | Repair entry              | Must     | S2         | The user records what was repaired, the date, and whether it was simple or complex. The record moves to Repair and still shows no methane avoided.    | Done        |
| F22 | Validation entry and rule | Must     | S2         | The user records a follow-up survey result and date. Only this entry moves a record to Validation. A repair entry alone never does.                   | In progress |
| F23 | Timeline                  | Should   | S2         | A timeline shows every stage entry with dates, so what happened is visible in one place.                                                              | Not started |
| F24 | Simulated flag and label  | Must     | S1, S2, S3 | Simulated entries are flagged in the database and labeled everywhere they appear, including the map, timeline, comparison and exports.                | Partial     |

## F. Export

| ID  | Feature           | Priority | Screen | Done when                                                                                                                                                                                                                | Status      |
| --- | ----------------- | -------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| F25 | JSON export       | Must     | S2     | The export contains the source data and attribution, assumptions with labels, recommendation and reasoning, decisions, every lifecycle entry, simulated flags and the current stage. It opens correctly outside the app. | In progress |
| F26 | Printable summary | Should   | S2     | A printable view of the same record is available.                                                                                                                                                                        | Not started |

## G. Demo and impact

| ID  | Feature                     | Priority | Screen | Done when                                                                                                                                                                                                                           | Status      |
| --- | --------------------------- | -------- | ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F27 | Before-and-after comparison | Must     | S3     | The same set of about ten real detections is shown handled in arrival order versus Plume's order, with visits, cost and active emissions found for both. It is labeled a model estimate. Changing an assumption changes the result. | Not started |
| F28 | Worked example record       | Should   | S2     | One real detection is seeded and can be walked through all four stages, with later stages labeled simulated and no reduction counted before Validation.                                                                             | Not started |
| F29 | Seed and reset script       | Must     | —      | A script restores the demo to a known state with real detections and flagged simulated entries.                                                                                                                                     | Not started |
| F30 | Limitations page            | Must     | S5     | The page lists the limitations from `project-overview.md`, including the 30-day data delay, approximate locations, simulated steps and unproven need.                                                                               | Not started |

## H. Platform and submission

| ID  | Feature                        | Priority | Screen | Done when                                                                                                                                   | Status      |
| --- | ------------------------------ | -------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F31 | API key kept on the backend    | Must     | —      | The Carbon Mapper key, if needed, is in a backend environment variable only. It is not in the browser, the logs or the repository.          | Done        |
| F32 | Public repository with license | Must     | —      | The repo is public, has a detectable open-source license, and includes build instructions.                                                  | Not started |
| F33 | Hosted app URL                 | Should   | —      | The app runs at a public URL so judges can try it.                                                                                          | Not started |
| F34 | Demo video                     | Must     | —      | A public demo video shows the map, a detection, the recommendation, the lifecycle log and the export. It states the data limits.            | Not started |
| F35 | Devpost project page           | Must     | —      | The page explains the problem, users, approach, expected environmental benefit, tools and limitations, and matches what was actually built. | Not started |

## I. Quality

| ID  | Feature                                | Priority | Screen | Done when                                                                                                                                                            | Status      |
| --- | -------------------------------------- | -------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| F36 | Tests for triage, lifecycle and ingest | Must     | —      | Tests cover triage with missing inputs, the Validation rule, the no-leak-label rule for unconfirmed records, and the ingest mapping using a saved real API response. | Not started |
| F37 | Accessibility                          | Should   | All    | Text meets 4.5:1 contrast, controls are labeled, focus moves sensibly, and the stage palette is readable without color.                                              | In progress |
| F38 | Phone layouts                          | Could    | All    | The map, list and detail screens work at phone width.                                                                                                                | In progress |

## Not in this version

These match the out-of-scope list in `project-overview.md`.

- Detecting methane, processing satellite imagery, or recomputing emission rates
- Live alerts (public data is released about 30 days after acquisition)
- Dispatching technicians, creating work orders, or replacing maintenance and workflow systems
- Identifying the exact leaking component
- Private operator data, field sensors, or commercial satellite access
- Confidence scores or emission estimates the source does not provide
- Claims of tonnes avoided from recommendations
- Regulatory compliance reporting
- User accounts

## Suggested build order

1. F1 and F31 as a feasibility spike: make one real Carbon Mapper call and confirm which fields come back. If it fails, switch to F5.
2. F16, F17, F22, F24 and F36: triage and lifecycle logic with tests, before any screen depends on them.
3. F2, F4 and F29: the cached snapshot, attribution and the seed script.
4. F6, F7, F10, F11 to F14: the map and the detail panel.
5. F15 and F19 to F21: assumptions and the lifecycle forms.
6. F25 and F27: export and the before-and-after comparison.
7. F30, F3 and F8, then the other Shoulds.
8. F32, F34 and F35 for the submission.

### Verified feature-state updates

| Feature                         | Status      | Evidence                                                                                                                         |
| ------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| F1 Public Carbon Mapper data    | In progress | Live proxy and investigation routes exist; ingest/caching mapping still requires final stabilization                             |
| F4 Source/provenance context    | In progress | Source evidence is displayed in Confirmation and export paths, but every record does not yet carry a unified fetch/source footer |
| F6 Map with detections          | Done        | Existing dashboard loads public detections through the map/catalog implementation                                                |
| F7 Stage navigation/text        | In progress | Lifecycle workflow navigation has text and state; map stage markers remain legacy behavior                                       |
| F10 Approximate-location notice | In progress | Scope exists in UI concepts, but a universal screen notice should be audited                                                     |
| F20 Confirmation entry          | Done        | Confirmation outcome is saved in the lifecycle record; Repair is blocked unless active leak is confirmed                         |
| F21 Repair entry                | Done        | Repair/deferral, technician, date and post-repair fields are implemented                                                         |
| F22 Validation entry/rule       | In progress | Modular lifecycle validation and report are implemented; full end-to-end evidence persistence needs verification                 |
| F24 Simulated/field labels      | Partial     | Repair/Confirmation records carry `isSimulated`; labels are not uniform across all UI/export surfaces                            |
| F25 JSON export                 | In progress | Validation JSON export exists; unified lifecycle export for every stage is missing                                               |
| F29 Seed/reset                  | Not started | No reproducible seed/reset script is documented as a complete feature                                                            |
| F30 Limitations page            | Not started | No `/limitations` route is implemented                                                                                           |
| F31 API key ownership           | Done        | Provider keys are server-side; public geocoding/Mapbox fallback behavior is separate                                             |
| F36 Critical tests              | Not started | Lifecycle/API unit tests and browser tests are not established                                                                   |
| F37 Accessibility               | In progress | Forms, focus, labels and responsive layouts were improved; full contrast/keyboard audit remains                                  |
| F38 Phone layouts               | In progress | Stage screens are responsive; legacy map may still require verification                                                          |
