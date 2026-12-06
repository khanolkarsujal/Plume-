# Plume

Tagline: Detect methane. Take action.
Team: Obsidian (Morax, Nasreen, Lidiya, Hairon)
Hackathon: Green Shift Hacks (Devpost). Deadline: Dec 11, 2026 at 3:30am IST.

## Overview

Plume is a map-first web app that shows where public satellite and aircraft data has found methane plumes, then helps a methane program team decide what to do next and keep a record of what happened. Real detections from Carbon Mapper's open data appear as points on a map. The user clicks a point to see what was detected and how uncertain it is, and gets a recommendation: send a field crew now, re-survey first, or deprioritize. The user then logs the rest of the story: was a crew sent, did it confirm an active leak, was a repair made, and did a follow-up survey show the repair worked. Each step is saved as documentation that can be exported and attached to the maintenance or workflow system the operator already uses.

The app follows the four-stage lifecycle described by Daniel Zimmerle (Colorado State University, METEC): Indication, Confirmation, Repair, Validation.

Plume does not detect methane itself, does not replace the maintenance software operators already have, and never declares a leak confirmed. A detection is an indication until a crew confirms it. A repair is not proven until a follow-up survey shows the emission stopped.

## The Problem, With Evidence

Each point below is labeled by how well supported it is.

| Finding | Label | Source |
|---|---|---|
| Methane detection is already mature and competitive (satellites, aircraft, optical gas imaging, handheld detectors). | Reasonable inference from team research | Team research, to be re-checked |
| Remote detections such as aerial overflights can take days to a week or more to reach the company. By the time a crew arrives, the problem may no longer be visible. | Expert statement | Daniel Zimmerle, METEC, email reply, Dec 2026 |
| Emissions can be intermittent, so a real detection can be hard to confirm later. | Expert statement | Daniel Zimmerle |
| Detections can be false positives, and operators weigh whether those and failed follow-ups are worth the cost. | Expert statement | Daniel Zimmerle |
| Robust software already tracks detections through all four stages at many operators, often inside internal workflow systems. | Expert statement | Daniel Zimmerle |
| New tools will need to integrate with existing systems, and competing with those systems is generally futile. | Expert opinion | Daniel Zimmerle |
| Public data shows how often a source emits (persistence) and when a good-conditions overpass saw nothing (null detects). | Verified from documentation | Carbon Mapper Product Guide |
| Whether smaller operators lack tools for this decision, and whether anyone would pay for a better decision, is unknown. | Unknown | Not yet researched |

Zimmerle's feedback is why Plume is not another alert-to-repair dashboard. It is built around the decision before dispatch (is this indication worth a visit?) and around a record that plugs into existing systems.

This is still a hypothesis. We have not proven that operators lack tools for this decision, that AI is needed, or that the idea is unique.

## Goals

1. **Make detections visible on a map.** Real public detections appear as points with location, observation time, emission estimate and uncertainty where the source provides them.
2. **Turn an uncertain indication into a clear next action.** Each selected detection gets one recommendation, with every input and rule shown.
3. **Track the whole lifecycle in one place.** Each detection can move through Indication, Confirmation, Repair and Validation, with what happened at each step recorded.
4. **Use real evidence of intermittency.** Triage rules use Carbon Mapper's persistence and null-detect information where available, instead of invented numbers.
5. **Keep uncertainty visible.** If the source gives no value, the app shows "not provided" and never invents a confidence score or emission estimate.
6. **Make impact claims defensible.** Plume reports a labeled model estimate with editable assumptions, and counts a reduction only after validation.
7. **Fit into existing workflows.** Every record exports as structured data and a printable summary.

## Core User Flow

1. The user opens Plume and sees a map of public methane plume detections, with points colored by lifecycle stage.
2. The user filters by date range, region, sector and instrument, then clicks a point.
3. A detail panel shows the plume ID, location, observation time, instrument, sector if provided, emission estimate and uncertainty if provided, wind speed and direction if provided, and the source's persistence and null-detect history where available.
4. The record starts as an Indication. Plume computes the delay between observation and notification. In the demo this delay is user-set, because public data is released about 30 days after acquisition.
5. The user reviews the assumptions (cost of a field visit, likelihood an emission is still active after the delay, value of finding a leak). Each carries an evidence label.
6. Plume shows the recommendation with its reasoning and a list of unknowns.
7. The user records the decision: send a crew or not, with date and notes. If a crew goes, the user logs the inspection method, such as optical gas imaging or a handheld detector.
8. The user logs the Confirmation result: confirmed active leak, not active at the time of the visit, false positive, or unable to determine.
9. If a leak is confirmed, the user logs the Repair: what was done, the date, and whether it was simple or complex.
10. The user logs the Validation: a follow-up survey result and date. Only this entry moves the record to Validation. A completed repair alone does not.
11. At any point the user can export the full record.

## Worked Example

This example shows how one real public detection moves through the app. The Indication values come from the example response in Carbon Mapper's Product Guide. Everything after that is simulated and labeled as such.

**Stage 1, Indication (real public data).**
- Plume ID: tan20260908t123622c40s4001-A, methane, Tanager satellite, observed 2026-09-08 at 12:36 UTC.
- Emission estimate: about 1,882 kg/hr, with an uncertainty of about 352 kg/hr.
- Wind: about 3.75 m/s.
- Published: 2026-10-08, about 30 days after the observation.
- Important: this is an instantaneous emission estimate. Carbon Mapper states it reflects only that single observation and does not represent the source's overall emissions. Plume displays it that way and does not multiply it into an annual figure.

**Stage 2, Triage (rules plus labeled assumptions).** Plume shows the delay, the source's persistence if available, and a recommendation with its reasoning. The assumptions behind the estimate are hypotheses until sourced.

**Stage 3, Confirmation (simulated).** The user logs a crew visit and one of the four outcomes. If the outcome is "not active at the time of the visit", the record stays unresolved and no reduction is counted.

**Stage 4, Repair (simulated).** The user logs a repair. The record still shows no methane avoided.

**Stage 5, Validation (simulated).** The user logs a follow-up survey showing the emission stopped. Only now does the record count toward the impact estimate, and it is labeled as a simulated demonstration.

## Features

### Map view

- Interactive map with one point per detection, colored by lifecycle stage.
- Filters for date, region, sector and instrument.
- A visible note that locations are approximate. Carbon Mapper states that plume and source locations may not align exactly with infrastructure, and publishes a geolocation accuracy for Tanager (CE90 of 50 meters).
- Public data shows a broad facility area, not the exact leaking component. Plume never claims exact equipment identification.

### Detection detail panel

- Fields from the source: plume ID, gas, coordinates, observation timestamp, instrument or platform, emission rate and uncertainty, wind speed and direction, sector, publication time.
- Source-level context where available: persistence (plumes detected divided by unobscured overpasses) and null detects (good-conditions overpasses with no detection).
- Concentration measurements and emission rates are kept separate and never converted into each other inside Plume.

### Triage and recommendation

- Transparent rules using notification delay, persistence, and any uncertainty provided.
- A simple expected-value estimate comparing investigation cost to the value of finding an active leak, under assumptions the user can edit.
- Output is one of three recommendations, with a reasoning panel and a list of unknowns. No fake confidence scores.
- Ordinary rule-based logic is used wherever it does the job. AI is added only where it clearly helps, such as explaining a record in plain language, and it never declares a leak confirmed.

### Evidence labels

- Every assumption and statement carries one of: verified fact, expert opinion, reasonable inference, hypothesis, unknown.
- Default assumptions start as hypotheses until a source is attached.

### Lifecycle log

- A guided form for each stage: dispatch decision, confirmation result, repair details, validation result.
- A history timeline per record, so "what happened, did we send a crew, did it get fixed?" is visible in one place.
- A repair entry never marks a leak as stopped. Only a validation entry does.

### Documentation export

- Structured JSON plus a printable summary per record.
- Contents: source data and its source, assumptions with labels, recommendation and reasoning, decisions, every lifecycle entry with dates, and current stage.
- Designed to attach to an existing workflow or maintenance system.

### Platform

- Web app. Proposed stack, not final: React and TypeScript frontend, FastAPI backend, SQLite for saved records, a web mapping library for the map.
- Public repository with a license and build instructions, as the hackathon requires.

## Before-and-After Demonstration

The demo uses the same set of about ten real public detections in both runs.

**Before (no triage).** Investigate every detection in the order it arrives. Plume shows the number of visits, the total simulated cost, and how many visits find an active emission under the stated assumptions.

**After (with Plume).** Handle the same detections in Plume's recommended order, skipping or deferring those the rules flag as unlikely to still be active. Plume shows the same three numbers.

Rules for this demo:
- The comparison is a model estimate, labeled as such, with every assumption visible and editable.
- It uses no private data and states that the field results are simulated.
- It does not claim real methane reductions. It shows how a different decision order changes visits and cost under stated assumptions.
- The user can change an assumption on screen and watch the comparison change, which shows the model is not hard-coded.

## Data Sources

### Primary: Carbon Mapper open data

- Access through the Carbon Mapper data portal and Data API. The plumes endpoint returns fields including plume ID, gas, coordinates, scene timestamp, instrument, emission rate with uncertainty, wind speed and direction, sector and publication time.
- Source-level products give persistence and number of positive detects. Scene outlines support null-detect information.
- Release timing: most products are released publicly about 30 days after acquisition.
- Terms: data is generally available for non-commercial purposes under Carbon Mapper's Terms of Use. The team must read the terms before submission and credit the source.

### Backup: UNEP IMEO Eye on Methane (MARS data)

- Downloadable datasets, including sources and plumes as CSV.
- Satellite data and metadata are made public about 30 days after an emission event.
- A secondary source says the original MARS data is licensed CC BY-NC-SA 4.0. Verify on the UNEP site before use, then credit the source and keep the project non-commercial.

### Calculation background

- Emission rates in the public data come from the integrated mass enhancement method. A common explanation is that the enhancement is summed over the plume area to get mass, then the emission rate is estimated as wind speed times that mass divided by plume length.
- Plume does not recompute this. It uses the published emission rate and uncertainty. Open-source repositories exist for the method and can support an explainer page, but several appear to be student or research projects and need review before any code is reused.

### Not used

- Private operator data, industrial sensors, commercial satellite APIs, and proprietary facility datasets. Every simulated element is labeled.

## Environmental Impact Framing

- Impact is an expected-value model estimate: how a better investigation decision changes the number of active leaks found per dollar spent, under stated assumptions.
- The app keeps five quantities separate and never treats them as interchangeable: detected, estimated, investigated, repaired, and independently verified.
- No claim of tonnes of methane avoided is made from recommendations alone. Reductions count only for records that reach Validation, and in the demo those entries are simulated and labeled.
- The team's research notes cite methane's warming effect relative to CO2 and an IEA estimate that a large share of fossil-fuel methane emissions can be cut with existing technology. These figures have not been checked against their original sources and must be verified before the final submission.

## Limitations (to appear on the project page)

1. Public data is released about 30 days after acquisition, so Plume replays past detections and cannot triage live alerts.
2. The notification delay in the demo is simulated.
3. Crew visits, repairs and follow-up surveys in the demo are simulated.
4. Plume locations are approximate and do not identify the exact leaking component.
5. Detection data covers large emitters. Small leaks below satellite detection limits are not visible. Carbon Mapper lists a 90% probability of detection of roughly 90 to 180 kg/hr for Tanager under stated conditions.
6. Default assumptions are hypotheses until sourced.
7. Zimmerle's feedback concerns oil and gas operators. It may not apply to smaller operators, biogas plants or other sectors.
8. Many operators already have lifecycle software. Plume is a prototype for the decision step and the exportable record, not a replacement for those systems.
9. We have not proven the need, willingness to pay, or that AI is required.

## Scope

### In Scope

- Map of public Carbon Mapper detections, with filters and stage coloring.
- Detection detail panel using real public data fields.
- Editable assumptions with evidence labels.
- Rule-based recommendation with reasoning and unknowns.
- Lifecycle log covering dispatch, confirmation, repair and validation.
- Export of the full record.
- The before-and-after demonstration and the worked example.
- A limitations section on the project page.

### Out of Scope

- Detecting methane, processing satellite imagery, or recomputing emission rates.
- Live alerts.
- Dispatching technicians, creating work orders, or replacing maintenance and workflow systems.
- Identifying the exact leaking component.
- Private data, field sensors, or commercial satellite access.
- Confidence scores or emission estimates the source does not provide.
- Claims of tonnes avoided from recommendations.
- Regulatory compliance reporting.

## Success Criteria

1. The map loads real public detections from Carbon Mapper and shows points with a visible stage color.
2. Selecting a point shows its source fields, and any field the source did not provide shows "not provided".
3. Each record shows its stage and the notification delay, and states that the demo delay is simulated.
4. Every recommendation shows its inputs, the rules that fired and a list of unknowns, with no invented confidence number.
5. Changing an assumption changes the expected-value estimate and can change the recommendation.
6. The estimate is always labeled "model estimate" and lists its assumptions with evidence labels.
7. The lifecycle log records dispatch, confirmation, repair and validation, and a record cannot reach Validation without a follow-up survey entry.
8. The before-and-after demo runs on the same detections and shows visits, cost and active emissions found for both runs.
9. The exported record contains the source data, assumptions, recommendation, decisions, every lifecycle entry and the current stage, and opens correctly outside the app.
10. The project page states the limitations listed above.
11. The public repository has a license and build instructions, the demo video is public, and the project is submitted before Dec 11, 2026 at 3:30am IST.

## Open Items

- Team decision on the final MVP direction. This overview assumes triage plus lifecycle tracking.
- Hairon's role is still to be confirmed.
- Read Carbon Mapper's Terms of Use and verify the UNEP data license.
- Test one real Carbon Mapper API call and confirm the fields before the build starts.
- Find published sources for the assumptions: how often remote detections are not confirmed, how long emissions persist, and typical field investigation costs.
- Verify research items carried from earlier work: the IEA publication dated May 4, 2026, the Stanford article dated Oct 14, 2026, and the cited warming and abatement figures.
- Not yet reviewed: Stanford and METEC publications.

## Timeline

- Planning through Dec 4.
- Build about Dec 5 to Dec 8. Morax's last university exam is Dec 7.
- Presentation and demo video about two days after the build.
- Small buffer before the Dec 11, 3:30am IST deadline.
