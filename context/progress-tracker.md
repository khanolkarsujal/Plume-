# Progress Tracker

## Implementation Status Update — Dec 6, 2026

This section supersedes the planning-only status below and records the implementation work completed on the `feature/reliable-methane-lifecycle` branch.

### Current Phase

- **Active phase:** implementation and integration.
- **Deadline:** Dec 11, 2026 at 3:30am IST.
- **Stack in use:** Next.js 13 Pages Router, React 18, Express custom server, TypeScript, Zustand and Sass modules.
- **Primary branch:** `feature/reliable-methane-lifecycle`, created from `nextjs-methane-workflow`.

### Completed Implementation

- Carbon Mapper public data is consumed through the Next.js/Express server proxy.
- NASA EMIT, UNEP MARS and Carbon Mapper historical evidence are queried through `/api/investigate/run`.
- Four workflow routes exist: `/`, `/confirmation`, `/repair` and `/validation`.
- The lifecycle navigation shows current, completed and blocked stages.
- Confirmation captures a field outcome and saves lifecycle confirmation state.
- Repair captures equipment, defect, repair/deferral, safety acknowledgement, post-repair data and reviewer context.
- Server-side AI guidance is implemented through `/api/ai/guidance` with schema validation.
- Gemini credentials are server-side only and are not exposed through `NEXT_PUBLIC_*` variables.
- Validation compares available ground evidence and derives one of `Verified`, `Partly verified`, `Not verified`, or `Needs data`.
- Lifecycle records can be synchronized through `/api/lifecycle/:id` and are stored as JSON files under `.data/lifecycle`.
- A server-side geocoding proxy avoids browser CORS calls to Photon.
- The stage workflow has a compact responsive UI and one vertical scroll container.
- `/validation` uses the modular lifecycle implementation based on `LifecycleRecord`.
- Obsolete V2 Validation and legacy Repair/Validation stores removed or excluded from active use.
- Workflow route metadata centralized in `src/lifecycle/workflow.ts`.
- Lifecycle and investigation responses validate with Zod schemas before use.
- Invented confirmation location removed; location now shows `Not provided` until source data provides it.
- `npm run lint` and `npm run build` pass after complexity cleanup.

### Known Incomplete Work

- The original triage recommendation and editable-assumption screens are not fully implemented.
- The cached snapshot/SQLite snapshot, reset script and seed set are incomplete or absent.
- `/compare`, `/assumptions` and `/limitations` are missing.
- Persistence should use a proper database or managed storage instead of `.data/lifecycle` alone.
- Before/after export, printable report and full lifecycle export require final integration and testing.
- A real test suite for lifecycle, triage, ingest and export has not been completed.
- The feature list, architecture and UI context still require reconciliation with Next.js/Express.
- Hosting, demo video, Devpost page and final submission materials remain pending.
- UNEP licence and Carbon Mapper terms must be reviewed and recorded.

### Immediate Next Unit

1. Correct and complete lifecycle persistence and remove temporary legacy stores.
2. Implement or explicitly cut triage assumptions/recommendations according to the time remaining.
3. Add a unified lifecycle JSON export and complete validation export.
4. Add `/limitations` and `/compare` only after the core flow is stable.
5. Implement critical lifecycle and API tests.
6. Reconcile the PRD and context documents with the actual Next.js implementation.

---

## Current Goal

- Run the feasibility spike: make one real Carbon Mapper API call, confirm which fields come back and whether an account or key is needed, and confirm the team's MVP direction (F1, F31, and F5 as the fallback).

## Completed

- Chose Green Shift Hacks (Devpost) as the target hackathon.
- Finished the two-day research phase and collected a shortlist of climate ideas, then moved to methane emissions.
- Locked the project as Plume with the tagline "Detect methane. Take action." and the team name Obsidian. Team: Morax (leader, research, plan), Nasreen (backend and AI), Lidiya (frontend and AI), Hairon (role to confirm). Tools: Notion teamspace, Discord server, GitHub repo "plume".
- Emailed Daniel Zimmerle (Colorado State University, METEC) on Dec 2 and received a detailed reply. Main points: the indication, confirmation, repair and validation stages; remote detections can reach the operator days to a week or more late; emissions can be intermittent; false positives have a cost; existing lifecycle software already covers much of the process; new tools should integrate, not replace.
- Wrote a master context document covering the idea history, methane research, competitors, Zimmerle's feedback, evidence rules and open questions.
- Narrowed the product idea from an alert-to-repair dashboard to decision support for uncertain remote methane detections, with a lifecycle record. This is still a hypothesis.
- Chose a map-first scope: real public detections on a map, then recommendation, crew sent or not, repair, follow-up validation and exportable documentation.
- Checked the public data sources. Carbon Mapper has a public data portal and API with plume locations, emission estimates and uncertainty, wind and timestamps, plus source-level persistence and null-detect data. Most products are released about 30 days after acquisition, for non-commercial use. UNEP Eye on Methane has downloadable CSV datasets, also released about 30 days after an event, with a secondary source stating CC BY-NC-SA 4.0. No API call has been tested yet.
- Drafted the context files as proposals for team review: project-overview.md (version 3), architecture.md, ai-workflow-rules.md, code-standards.md, featurelist.md and mvpdemo.md.

## In Progress

- None. The next step is the API test call.

## Next Up

1. Feasibility spike: one real Carbon Mapper API call, confirm the fields, check whether an account or key is needed, and read the Terms of Use. If it fails, switch to the UNEP CSV (F1, F31, F5).
2. Build triage and lifecycle logic with tests: the recommendation rules, the expected-value estimate, the stage rules and the Validation rule (F16, F17, F22, F24, F36).
3. Build ingest, the cached snapshot, source attribution and the seed script (F1, F2, F4, F29).
4. Build the map and the detail panel (F6, F7, F10, F11 to F14).
5. Build assumptions and the lifecycle forms (F15, F19 to F21).
6. Build export, the before-and-after comparison and the limitations page (F25, F27, F30).
7. Add the open-source license, README, hosting, demo video and Devpost page, then submit by the evening of Thu Dec 10 (F32 to F35).

## Open Questions

### Resolved by implementation

- Project framework: Next.js 13 + React 18 + Express custom server for the active branch.
- Primary public source: Carbon Mapper API/proxy is operational.
- The frontend and backend have a custom server route instead of the originally proposed Vite/FastAPI split.
- Lifecycle storage exists through `/api/lifecycle/:id`; SQLite remains incomplete.
- AI is server-side and Gemini credentials must stay outside browser variables.
- Stage navigation and lifecycle guards are implemented.
- Field confirmation, repair/deferral and validation routes exist.
- UI scroll, responsive layout and stage navigation have been simplified.

### Still open

- **RESOLVED (pending the API test):** The primary data source is Carbon Mapper, with UNEP Eye on Methane as the backup.
- Does the Carbon Mapper API need an account or key, and do its Terms of Use allow our use in a hackathon prototype? Test on Dec 4.
- Is the UNEP data license really CC BY-NC-SA 4.0? Only a secondary source says so. Check the UNEP site.
- Is the final MVP direction triage plus lifecycle tracking? The team was still choosing between indication triage, repair evidence and integration.
- What is Hairon's role?
- Which map library and tile provider, and do their usage terms fit?
- Where do the frontend and the FastAPI backend get hosted so judges can try it?
- Which package manager and which frontend test runner?
- Which open-source license? Check what Green Shift Hacks requires.
- What is the video length limit on the Devpost page? The plan assumes about 3 minutes.
- Where do the assumptions come from? We need published numbers for how often remote detections go unconfirmed, how long emissions persist, and what a field visit costs. Until then they are labeled hypotheses.
- Is Zimmerle happy to be named in the public demo video and project page? If not, use "a methane measurement researcher".
- Verify the research items carried from earlier work: the IEA publication dated May 4, 2026, the Stanford article dated Oct 14, 2026, and the methane warming and abatement figures.
- Review the Stanford and METEC publications, which have not been read.
- Which real detection will be the main demo example? It should come from Nasreen's own API test, not the documentation sample.
- There is no wireframe or UI context file yet. Do we need one, or does the feature list cover it?

## Architecture Decisions

- **Map-first, public data only.** Plume shows real public detections on a map and does not detect methane itself. This avoids competing with detection providers and needs no private data or sensors.
- **Four-stage lifecycle as the backbone.** Records move through Indication, Confirmation, Repair and Validation, following Zimmerle's terms. A record reaches Validation only through a follow-up survey entry, never from a repair alone.
- **Decision before dispatch.** The recommendation (Investigate now, Re-survey first, Deprioritize) comes from transparent rules and a simple expected-value estimate, not from AI.
- **Data honesty.** A field the source did not provide stays null and shows "not provided". No confidence scores or emission estimates are invented.
- **Impact claims.** The estimate is always labeled "model estimate" with its assumptions and evidence labels. A reduction counts only for a record at Validation, and simulated entries are labeled everywhere.
- **Historical data, stated openly.** Public data is released about 30 days after acquisition, so the demo replays past detections and simulates the notification delay.
- **Backend needed.** Unlike a client-only app, Plume needs a backend to fetch and cache public data and store lifecycle entries. The files propose FastAPI with SQLite, with the API key kept on the backend only.
- **Cached snapshot.** The backend stores a snapshot of public data, so the demo works if the live API is slow or blocked.
- **Integrate, don't replace.** Records export as structured data so they can attach to the maintenance or workflow system an operator already uses.
- **AI is optional.** Triage is rule-based. If AI is added, it only explains a record and never sets a stage, recommendation, confidence value or estimate.

## Session Notes

- Deadline: Fri Dec 11, 2026 at 3:30am IST (the night of Thu Dec 10). Plan to submit by the evening of Thu Dec 10.
- Green Shift Hacks: online, Devpost, students only, $125 single prize, 307 participants at last check. The only judging criterion is Environmental Impact.
- Submission needs: a working prototype, a project page explaining the problem, users, approach, expected environmental benefit, tools and limitations, a demo video, and source code or build instructions.
- Schedule: planning through Dec 4, build about Dec 5 to Dec 8, presentation and video about two days after, small buffer. Morax's last university exam is Mon Dec 7.
- Our working rubric (35% impact calculation, 20% evidence, 15% feasibility, 15% user validation, 10% weakness of existing solutions, 5% before-and-after) is for self-scoring only and is not the official criterion.
- Not proven: that operators lack tools for this decision, that smaller operators are underserved, that AI is needed, that anyone would pay for it, or that the idea is unique.
- project-overview.md version 3, architecture.md and the other context files contain proposals, including the stack, hosting, map library and the default assumptions. Correct them as decisions are made. The file saved as project-overview-v3.md should replace project-overview.md once the team agrees.
