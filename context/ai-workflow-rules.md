# AI Workflow Rules

## Approach

Build this project incrementally using a spec-driven workflow. The context files define what to build (`project-overview.md`), how to build it (`architecture.md` and `code-standards.md`), and the current state of progress (`progress-tracker.md`). Always implement against these specs. Do not infer or invent behavior from scratch.

The data-honesty invariants in `architecture.md` outrank speed and features. Plume's credibility depends on never inventing a value, never calling an unconfirmed detection a leak, and never counting a reduction before validation. Because of the hackathon deadline, get the core flow working end to end first (real detections on the map, detail panel, recommendation, lifecycle log, export), and add anything else only after that works.

The build window is about Dec 5 to Dec 8, and the deadline is Dec 11, 2026 at 3:30am IST. If time runs short, cut features, never invariants.

## Scoping Rules

- Work on one feature unit at a time
- Prefer small, verifiable increments over large speculative changes
- Do not combine unrelated system boundaries in a single implementation step
- Build in the order listed under Next Up in `progress-tracker.md` unless told otherwise
- Test the real Carbon Mapper API call (or the UNEP CSV fallback) before building anything that depends on it

## When to Split Work

Split an implementation step if it combines:

- Changes to the integrity-critical modules (`app/ingest`, `app/triage`, `app/lifecycle`) and UI changes
- Backend changes and frontend changes, unless the change is only wiring an agreed endpoint
- Ingest changes (fetching and mapping public data) and triage changes (rules and estimates)
- Changes to the stage rules and changes to the lifecycle forms
- Behavior not clearly defined in the context files

If a change cannot be verified end to end quickly, the scope is too broad. Split it.

## Handling Missing Requirements

- Do not invent product behavior not defined in the context files
- If a requirement is ambiguous, resolve it in the relevant context file before implementing
- If a requirement is missing, add it as an open question in `progress-tracker.md` before continuing
- Do not weaken an invariant in `architecture.md` to make a feature work. Raise it as an open question instead.
- If a source field is missing or unclear in the Carbon Mapper response, store it as null and show "not provided". Do not guess a value or fill a default.
- Do not invent default assumption values without an evidence label. A default with no source is labeled a hypothesis.

## Data and Claims Rules

- Never fabricate data, sources, statistics, citations or results, in code, seed data, copy or documentation.
- Seed data uses real public detections fetched from the source, or entries clearly flagged as simulated. A simulated entry is flagged in the database and labeled everywhere it is shown, including exports.
- Do not present any number as measured, verified or avoided unless the code path and the data support it. The estimate is always labeled "model estimate".
- AI-generated content, if used at all, only explains a record in plain language. It never sets a stage, a recommendation, a confidence value or an estimate.
- Do not copy code from third-party repositories without reviewing it, checking its license, and recording the source. Several open methane repositories are student or research projects.
- Carbon Mapper and UNEP must be credited wherever their data is shown. Keep the project non-commercial, as their terms require.

## Protected Files

Do not modify the following unless explicitly instructed:

- `node_modules/` and any third-party library internals
- `LICENSE`, because the hackathon requires a detectable open-source license
- Lock files, except through the package manager
- Generated build output (for example `dist/`)
- `.env*` files. Never read out, print or commit their contents, and never commit the Carbon Mapper API key or any other credential.
- The cached data snapshot and seed files, except through the documented ingest or seed script, so real and simulated records are never mixed by hand

## Keeping Docs in Sync

Update the relevant context file whenever implementation changes:

- System architecture or boundaries
- API endpoints or the data model (the frontend and backend must agree, so change the contract in `architecture.md` first)
- Storage model decisions
- Code conventions or standards
- Feature scope
- Which data fields come from the source and which are simulated
- The limitations list on the project page
- The Devpost description, which must match what is actually built

## Before Moving to the Next Unit

1. The current unit works end to end within its defined scope
2. No invariant defined in `architecture.md` was violated
3. `progress-tracker.md` reflects the completed work
4. The frontend build passes (`npm run build`) and the backend starts and passes its tests
5. The tests for the unit pass
6. If the unit touches ingest, triage or lifecycle, check by hand that:
   - a missing source value shows "not provided" and is stored as null
   - a record cannot reach Validation without a follow-up survey entry
   - no unconfirmed detection is called a leak anywhere in the interface or export
   - simulated entries are labeled
7. If the unit touches the map, detail panel or export, check that the data source is credited and the roughly 30-day release delay is not hidden
