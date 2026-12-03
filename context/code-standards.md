# Code Standards

## General

- Keep modules small and single-purpose. The code that decides what a record means (ingest, triage, stage rules) lives in a few clearly named backend modules and is not spread across the app.
- Fix root causes. Do not layer workarounds on top of a wrong mapping, a broken rule or a bad stage transition.
- Do not mix unrelated concerns in one module or component. Ingest, triage, lifecycle, export and UI stay separate.
- Never invent a value. A field the source did not provide is null, and the interface says "not provided".
- Write tests for triage, lifecycle and the ingest mapping before the UI depends on them.
- Update `progress-tracker.md` after every meaningful change, and keep `project-overview.md` and `architecture.md` accurate.

## TypeScript

- Strict mode is required throughout the frontend.
- Avoid `any`. Use explicit interfaces, narrowly scoped types, or `unknown` with narrowing.
- Validate unknown external input before trusting it. Everything the backend returns is external input to the frontend: check its shape before use.
- Represent every source field that may be missing as nullable (`number | null`), never as `0`, an empty string or a placeholder default. A missing value must not be drawable as a real value.
- Use a union type for the lifecycle stage (`Indication`, `Confirmation`, `Repair`, `Validation`) and exhaustive checks on it, so a new case cannot be missed.
- Include units in field names, for example `emissionRateKgHr` and `windSpeedMs`, so a rate cannot be confused with a concentration.
- Do not use non-null assertions (`!`) without a comment explaining why the value cannot be null.
- Coordinates are handled as longitude then latitude when they come from GeoJSON, and the order is converted in one place only. Name variables `lon` and `lat`, never `x` and `y`.

## Python (FastAPI backend)

- Use type hints everywhere and Pydantic models for every request, response and stored record.
- Source fields that may be missing are `Optional` with no default value filled in. Never substitute a made-up value.
- Keep `app/triage` as pure functions: input is a detection and a set of assumptions, output is a result. No database access, no network calls, no randomness.
- Only `app/lifecycle` may change a record's stage. Route handlers call it and never set a stage directly.
- Only `app/ingest` may call Carbon Mapper or read the UNEP files. Other modules read from the database.
- Keep units explicit in names, for example `emission_rate_kg_hr`. Do not convert between concentration and emission rate anywhere in the code.
- Store and pass timestamps in UTC ISO 8601. Convert for display only in the frontend, and show the timezone.
- Do not catch broad exceptions silently. Handle failures explicitly and return a clear error.

## React and Vite

- Use function components and hooks. Keep components presentational. Triage logic, stage rules and calculations live in the backend, not in components.
- Components never call Carbon Mapper directly. They call only our backend through `src/lib`.
- Keep transient state (selected point, filters, open panels) in React state. Do not store lifecycle data, assumptions or detections in local storage, session storage, IndexedDB or cookies.
- Handle every state of a data request explicitly: loading, loaded, empty, and failed. If the backend is serving the cached snapshot because the live fetch failed, say so on screen.
- Use React Router 6. Detection IDs are public data and may appear in the URL.
- Load no analytics and no third-party scripts. React, React Router, Tailwind and the map library are installed from npm and bundled by Vite, not loaded from CDNs. The only third-party requests are the map tiles, fonts and icons listed in `architecture.md`, and none of them receives lifecycle entries or assumptions.

## Styling

- Use Tailwind CSS. Colors, radii and fonts are tokens defined once in the Tailwind config, including one color token per lifecycle stage. Components use the token class names, never arbitrary values such as `bg-[#5b46e8]` or hardcoded hex.
- Stage is never shown by color alone. Every stage color comes with a text label, and the palette stays readable for color-blind users.
- Provide a list view of detections as an alternative to the map, so the information is reachable without the map.
- Meet WCAG AA contrast, 4.5:1 for normal text.
- Use real buttons, links and labeled inputs. Icon-only controls need an `aria-label`.
- Fonts need a real fallback stack. Map tiles and fonts may be slow or blocked, so the app stays usable without them.
- Show simulated data in a clearly distinct, labeled style everywhere it appears: the map, the detail panel, the timeline, the comparison and the export.
- Show data source credit (Carbon Mapper, UNEP) and the map attribution wherever those are used.

## Copy and Claims

UI text and documentation must say what is true.

- Call an unconfirmed detection a "detection", "indication" or "plume". Use "leak" only for a record with a crew confirmation entry.
- Do not write that methane was "avoided", "reduced" or "saved" for any record that has not reached Validation. For a simulated validation, label it as simulated.
- Always label estimates as "model estimate" and show the assumptions behind them.
- Do not call the data "live" or "real-time". It is historical, released about 30 days after acquisition.
- Do not state exact equipment or component identification. Locations are approximate.
- Do not present an emission rate as a total or annual figure. It is a single-observation estimate unless the source provides a source-level figure, and then the source-level label is shown.
- Do not write confidence percentages the source did not provide.
- Do not claim the tool replaces existing maintenance or lifecycle software.

## API and Data Handling

- The frontend talks only to our backend. The backend alone talks to Carbon Mapper.
- Keep the Carbon Mapper API key, if one is needed, in a backend environment variable. Never send it to the browser, log it or commit it.
- Map each source record to the internal detection model in one place (`app/ingest`). Keep the original source plume ID, the data source name and the fetch time on every record.
- If the live fetch fails, serve the cached snapshot and say so. Never show partial data as complete.
- Validate every external response before storing it. Reject or flag records with missing coordinates or timestamps instead of guessing.
- Return clear error messages for failures (source unavailable, rate limited, record not found). Never show a partial result as final.
- Follow the API contract in `architecture.md`. Change the contract there first, then in code.

## Data and Storage

- SQLite on the backend holds cached detections, assumptions, triage results and lifecycle entries. The frontend persists nothing.
- Real public records and simulated records are stored with a flag that tells them apart. Never mix them by hand. Use the documented ingest and seed scripts.
- Seed data uses real public detections fetched from the source, or entries flagged as simulated. The public repository contains no private data and no credentials.
- Provide a seed or reset script so the demo can be restored to a known state.
- Do not add any real operator, facility-owner or personal data.

## Testing

- Use `pytest` for the backend and a simple test runner for the frontend (to confirm).
- Test triage with fixed inputs, including a detection with missing uncertainty and one with missing persistence, and check the unknowns list.
- Test lifecycle rules: a record cannot reach Validation without a follow-up survey entry, a repair entry does not change the stage to Validation, and an unconfirmed record is never labeled a leak.
- Test the ingest mapping with a saved sample of a real API response, noting where the sample came from.
- Test that missing source fields stay null and render as "not provided".
- Test that exports contain the source attribution and the simulated flags.

## File Organization

Backend:

- `app/ingest/` — The only module that talks to Carbon Mapper or reads UNEP files. Maps source data to the internal model.
- `app/models/` — Pydantic models for detections, source context, assumptions, triage results and lifecycle entries.
- `app/triage/` — Pure functions for rules and the expected-value estimate.
- `app/lifecycle/` — Stage transitions and the lifecycle log. The only place that changes a stage.
- `app/export/` — Builds the exported record. Read-only.
- `app/api/` — FastAPI routes. A thin layer over the modules above.
- `tests/` — Backend tests, using saved real samples or clearly invented test records.

Frontend:

- `src/map/` — Map view, point layer, stage colors and filters.
- `src/detail/` — Detection detail panel.
- `src/triage/` — Recommendation, reasoning and unknowns display.
- `src/assumptions/` — Editable assumptions with evidence labels.
- `src/lifecycle/` — Lifecycle forms and timeline.
- `src/compare/` — Before-and-after demonstration.
- `src/ui/` — Shared components, layout, style tokens, the simulated label and the limitations page.
- `src/lib/` — API client and small shared helpers, with no triage logic.

Repository root: `LICENSE` (open source), `README.md` with build instructions, and the project docs: `project-overview.md`, `architecture.md`, `ai-workflow-rules.md`, `progress-tracker.md` and `code-standards.md`.
