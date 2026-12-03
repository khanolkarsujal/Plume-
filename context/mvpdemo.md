# MVP and Demo Plan

What Plume must do to be demo-ready for Green Shift Hacks, how to show it in about 3 minutes, and what to cut if time runs short. Features are numbered as in `featurelist.md` and screens as in `featurelist.md` (S1 to S5).

**Deadline:** Fri Dec 11, 2026 at 3:30am IST. That is the night of Thursday Dec 10, so plan to submit by the evening of Thu Dec 10 and keep a buffer.

**Check on the Devpost page:** the exact video length limit and the required submission fields. This plan aims for about 3 minutes. If the page says shorter, cut the script to fit.

## The MVP

The MVP is every **Must** feature in `featurelist.md`. In one sentence: a user sees real public methane detections on a map, opens one, gets a recommendation with its reasoning and unknowns, records whether a crew was sent, what it found, whether a repair was made and whether a follow-up survey proved it worked, and exports the full record, with simulated steps clearly labeled and no reduction counted before validation.

**Demo goal.** In about 3 minutes, prove three things:

1. The problem is real and the data is real: public detections on a map, and an expert's point that confirmation after remote detection is hard.
2. Plume helps with the decision and tracks what happened, without inventing values or overclaiming.
3. The environmental impact claim is honest: a labeled model estimate, with a reduction counted only after validation.

**The MVP is demo-ready when** all of these are true (they come from the success criteria in `project-overview.md`):

- [ ] The map loads real public detections from Carbon Mapper and shows points with a visible stage color.
- [ ] Selecting a point shows its source fields, and any missing field shows "not provided".
- [ ] Each record shows its stage and the notification delay, and says the demo delay is simulated.
- [ ] Every recommendation shows its inputs, the rules that fired and a list of unknowns, with no invented confidence number.
- [ ] Changing an assumption changes the estimate and can change the recommendation.
- [ ] The estimate is labeled "model estimate" and lists its assumptions with evidence labels.
- [ ] A record cannot reach Validation without a follow-up survey entry.
- [ ] The before-and-after comparison runs on the same detections.
- [ ] The exported record opens outside the app and carries the source attribution and simulated flags.
- [ ] The project page states the limitations.
- [ ] The repo is public with a detectable license and build instructions, and the video is public.

## Cut line

Build in the order in `featurelist.md`. If you fall behind, cut in this order and never cut a Must:

1. F18 Plain-language explanation.
2. F38 Phone layouts.
3. F5 UNEP CSV fallback. Keep it if the Carbon Mapper API turns out to be unusable, because it then becomes essential.
4. F26 Printable summary. Keep the JSON export.
5. F8 Filters.
6. F3 Persistence and null-detect context, if the API makes it hard to get. Say in the demo that it is a next step.
7. F9 List view and F23 Timeline, keeping a plain list of entries.
8. F37 Accessibility beyond the basics (labels, contrast, a text label for every stage color).

F33 (hosted URL) is a Should, but judges need to be able to try the app. Cut it last, and if it is cut, make sure the README lets someone run it locally in a few steps.

## Schedule to the deadline

A proposal. Adjust it to your time. Morax's last exam is Mon Dec 7, so that day is light.

| Dates | Focus | Features |
| ----- | ----- | -------- |
| Thu Dec 3 to Fri Dec 4 | Planning. Confirm the MVP direction. **Decision gate:** does a real Carbon Mapper API call work, and which fields come back? If not, switch to the UNEP CSV. | F1, F31, F5 |
| Sat Dec 5 | Triage and lifecycle logic with tests. Cached snapshot, attribution, seed script. | F16, F17, F22, F24, F36, F2, F4, F29 |
| Sun Dec 6 | Map and detail panel. | F6, F7, F10, F11 to F14 |
| Mon Dec 7 | Light day (exam). Assumptions screen or small fixes only. | F15 |
| Tue Dec 8 | Lifecycle forms, export, before-and-after comparison, limitations page. | F19 to F21, F25, F27, F30 |
| Wed Dec 9 | Shoulds, hosting, license and README. Rehearse, record the video, write the Devpost text. | F28, F33, F32, F34, F35 |
| Thu Dec 10 | Test on a clean browser, fix, submit by the evening. | — |

## Demo story and data

Use real public detections for the data and clearly label everything simulated.

- **Main example.** Use a real detection Nasreen pulls from the API in her test call, and not the documentation sample. Pick one that really has an emission estimate, wind and a sector, so the detail panel is full.
- **The honest-gap moment.** Pick a second detection that really lacks a field when you rehearse (for example no persistence data, or no uncertainty). Show that the panel says "not provided" and that the recommendation lists it as unknown. Do not stage a gap the data does not have.
- **The lifecycle moment.** Walk one record through all four stages and mark it simulated. For another record, log a crew visit that finds nothing active, and show that the record stays unresolved and counts for nothing.
- **Comparison set.** About ten real detections, used in both runs of the before-and-after comparison.

If Zimmerle's feedback is cited by name, confirm with him first that he is happy to be named. Otherwise say "a methane measurement researcher".

## The 3-minute script

Aim for about 2:50 so there is room to spare.

| Time | Screen | On screen | Voiceover |
| ---- | ------ | --------- | --------- |
| 0:00 to 0:20 | Title | Title card | "Satellites can now spot large methane plumes from space. But a detection is only an indication. Researchers told us that by the time a remote detection reaches the operator, days or even weeks may have passed, the leak may be intermittent, and sending a crew costs money. Plume helps decide what to do next." |
| 0:20 to 0:45 | S1 | The map with real public detections, points colored by stage, legend with text labels. | "This is real public data from Carbon Mapper, shown on a map. It is historical, released about thirty days after observation, and locations are approximate. Each color is a stage: indication, confirmation, repair, validation." |
| 0:45 to 1:10 | S2 | Click a point. The detail panel, the emission estimate, the "not provided" field, the delay setting. | "Here is one detection with what the source actually gave us. Where the source gave nothing, Plume says not provided. It never invents a confidence score. This emission rate is a single observation, not a total. The delay here is simulated, because public data is released late." |
| 1:10 to 1:35 | S2, S4 | Assumptions with labels. The recommendation, reasoning and unknowns. Change an assumption and show the result change. | "Plume recommends one of three actions, and shows its reasons and what it doesn't know. The assumptions are editable and labeled as hypotheses until we have sources. This is a model estimate, not a measured result." |
| 1:35 to 2:15 | S2 | The lifecycle log. Crew visit with nothing active on one record. Then a record through confirmation, repair and validation. | "Next the team logs what happened. If the crew finds nothing active, the record stays unresolved and counts for nothing. A repair alone isn't proof either. Only a follow-up survey moves a record to validated, and only then does it count. These steps are simulated and labeled as such." |
| 2:15 to 2:35 | S3 | The before-and-after comparison. | "On the same ten detections, investigating in arrival order versus Plume's order changes the number of visits and the cost. This is a model estimate, and the assumptions are on screen." |
| 2:35 to 2:50 | S2, S5 | The export, then the limitations page. | "Every record exports with its sources and simulated flags, so it can attach to the system an operator already uses. And we list our limits openly: delayed public data, approximate locations, simulated steps, and an unproven need." |
| 2:50 to 3:00 | Title | Name, tagline, repo and app links | "Plume. Detect methane. Take action. The code is open source, and you can try it at the link below." |

Notes:

- If F18 is cut, nothing in the script changes. It does not appear in it.
- If F5 or F3 are cut, remove the persistence mention and say the source-level data is a next step.
- Rehearse the clicks. The map loading and the lifecycle walk-through are the parts most likely to run slow.
- Record against the cached snapshot if the live API is slow, and say the data is a snapshot.
- The voiceover must be in English, or the video needs English subtitles.

## What the demo shows for the judging criterion

Green Shift Hacks judges on Environmental Impact: how clearly the project reduces waste, emissions, resource use or environmental harm. Plume is a decision-support tool, so the honesty of the claim matters most.

| What judges look for | What the demo shows |
| -------------------- | ------------------- |
| A clear route to reducing emissions | The path from detection to confirmation, repair and validation, with the reduction counted only at validation. |
| A credible, defensible calculation | A model estimate with visible, editable, labeled assumptions, and a before-and-after comparison on the same real detections. |
| Evidence the problem is real | Real public detections, an expert's description of the delay and confirmation problem, and source-level persistence data. |
| Honesty about limits | The limitations page, "not provided" fields, simulated labels, and the 30-day data delay. |

Our own working rubric (35% impact calculation, 20% evidence, 15% feasibility, 15% user validation, 10% weakness of existing solutions, 5% before-and-after) is for self-scoring. It is not the official criterion.

## Risks and fallbacks

| Risk | What to do |
| ---- | ---------- |
| The Carbon Mapper API needs an account, is slow or blocks us | Test it on Dec 4. If it fails, load the UNEP CSV (F5) or use the saved snapshot, and say so in the demo. |
| A judge says "this doesn't reduce emissions directly" | Say so first. Plume helps decide which indications are worth investigating, and counts a reduction only after validation. Show the model estimate and its assumptions. |
| A judge says existing software already covers this | Agree that lifecycle software exists. Plume focuses on the decision before dispatch and on an exportable record that integrates with existing systems. |
| Assumptions look arbitrary | They are editable and labeled hypotheses. Find published numbers for visit cost and persistence, and replace the hypothesis labels as sources are found. |
| The chosen detections lack the fields the demo needs | Pick detections during rehearsal that really have them, and one that really lacks a field for the honest-gap moment. |
| The hosted backend is down during judging | Keep the cached snapshot, a README that runs it locally, and the video as the fallback. |
| Time lost to the exam on Dec 7 | Treat Dec 7 as light, and keep Dec 9 and Dec 10 as buffer. |
| The demo runs over time | Rehearse with a timer. Cut the comparison segment's detail first, then shorten the intro. |

## Before you record

- [ ] The app runs with real public detections and the seeded simulated entries.
- [ ] The main example, the honest-gap detection and the comparison set are chosen and tested.
- [ ] Simulated labels are visible in the recording.
- [ ] The screen is clean, the font size is readable, and tabs are closed.
- [ ] One full rehearsal with a timer, with the whole flow working end to end.
- [ ] Permission checked if any expert is named.

## Before you submit

- [ ] The repo is public, has a detectable open-source license, and its README explains how to run it.
- [ ] No API key, secret or private data in the repo, the video or the screenshots.
- [ ] The hosted URL works in a fresh browser, or the README runs it locally.
- [ ] The video is public, within the length limit on the Devpost page, in English or with subtitles, and its link is in the form.
- [ ] The Devpost page explains the problem, users, approach, expected environmental benefit, tools and limitations, and matches what was actually built.
- [ ] Carbon Mapper (and UNEP, if used) are credited, and the project stays non-commercial.
- [ ] The limitations page and the project page both state that public data is released about 30 days after acquisition and that demo steps are simulated.
