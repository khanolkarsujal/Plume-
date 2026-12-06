# Architecture Context

## Verified Implementation Status — Dec 6, 2026

The implementation has progressed beyond the original proposed Vite/FastAPI architecture.

### Current stack

| Layer                 | Technology                                  | Role                                                                   |
| --------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| Frontend framework    | Next.js 13 Pages Router + React 18          | Workflow routes, server/custom API integration and client lifecycle UI |
| Language              | TypeScript 5                                | Strict frontend and server-side application types                      |
| Styling               | Sass modules                                | Page, form, navigation and responsive styles                           |
| State                 | Zustand                                     | Temporary UI/workflow state and session-backed lifecycle drafts        |
| Server                | Express inside `server.ts`                  | Custom Next.js server, API proxy and lifecycle routes                  |
| External data         | Carbon Mapper, NASA EMIT, UNEP MARS         | Public satellite evidence and historical plume investigation           |
| AI                    | Gemini-compatible server endpoint           | Contextual repair guidance only; never stage or verdict decisions      |
| Lifecycle persistence | JSON files under `.data/lifecycle`          | Single prototype record storage through `/api/lifecycle/:id`           |
| Map                   | MapLibre GL JS / existing legacy dashboard  | Public plume map and source selection                                  |
| Basemap               | CARTO, ArcGIS or the selected runtime style | Historical public map background                                       |

### Verified routes

| Route           | Purpose                                           |
| --------------- | ------------------------------------------------- |
| `/`             | Map and public detection indication               |
| `/confirmation` | Satellite comparison and field confirmation       |
| `/repair`       | Repair/deferral record and post-repair evidence   |
| `/validation`   | Ground/satellite validation and reviewer sign-off |

### Verified API routes

| Method   | Path                          | Purpose                                   |
| -------- | ----------------------------- | ----------------------------------------- |
| GET      | `/api/health`                 | Server health                             |
| GET/POST | `/api/investigate/run`        | Run multi-source plume investigation      |
| GET/POST | `/api/investigate/emit`       | NASA EMIT investigation                   |
| GET/POST | `/api/investigate/mars`       | UNEP MARS investigation                   |
| GET/POST | `/api/investigate/historical` | Carbon Mapper historical investigation    |
| GET/PUT  | `/api/lifecycle/:id`          | Load/save lifecycle record                |
| POST     | `/api/ai/guidance`            | Server-only AI contextual repair guidance |
| GET      | `/api/geocoding`              | Photon geocoding proxy                    |
| GET/POST | `/api/v1/*`                   | Carbon Mapper proxy                       |

### Current lifecycle boundaries

- `src/lifecycle/` owns lifecycle types, stage transition rules and validation rules.
- `src/store/useLifecycleStore/` owns the client lifecycle record and server synchronization draft.
- `server.ts` exposes lifecycle persistence, investigation APIs and AI guidance.
- Confirmation is the only screen that saves a confirmation outcome and may unlock Repair.
- Repair is the only screen that saves repair/deferral and post-repair evidence.
- Validation derives and exports the overall verdict from available evidence.

### Still proposed or incomplete

- SQLite cached detection storage.
- FastAPI/Pydantic backend (not currently used).
- UNEP CSV fallback.
- `/compare`, `/assumptions` and `/limitations` routes.
- Editable triage assumptions and expected-value recommendation.
- Seed/reset scripts and reproducible demo records.
- Production-managed persistence and hosting.

## Stack

| Layer              | Technology                                              | Role                                                                                                               |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Frontend framework | Vite + TypeScript                                       | Builds the client-side web app.                                                                                    |
| UI                 | React 18                                                | Screens, state, the map view, the detail panel and the lifecycle log.                                              |
| Routing            | React Router 6                                          | Moves between screens. Detection IDs may appear in the URL, since they are public data.                            |
| Styling            | Tailwind CSS 3                                          | Utility classes. Colour tokens, including one colour per lifecycle stage, live in the Tailwind config.             |
| Map                | A web mapping library (MapLibre GL JS proposed)         | Draws detections as points, colored by stage, with click-to-select. To confirm.                                    |
| Basemap tiles      | A public tile provider (to confirm)                     | Background map only. Must allow our usage and be credited.                                                         |
| Backend            | FastAPI (Python)                                        | Fetches and caches public detections, runs triage, stores lifecycle entries, builds exports.                       |
| Data validation    | Pydantic                                                | Typed models for detections, assumptions and lifecycle entries.                                                    |
| Database           | SQLite                                                  | Stores cached detections, assumptions, decisions and lifecycle entries. Single-tenant demo database.               |
| Primary data       | Carbon Mapper Data API                                  | Public plume detections and source-level persistence data. API access may require a free account. To confirm.      |
| Backup data        | UNEP IMEO Eye on Methane CSV downloads                  | Fallback if the Carbon Mapper API is unusable. Licence to verify.                                                  |
| Triage logic       | Plain Python rules plus a small expected-value function | Produces the recommendation. No AI is required for this.                                                           |
| AI (optional)      | A language model, only if time allows                   | Plain-language explanation of a record. It never sets a stage, a confidence value or a recommendation. To confirm. |
| Auth               | None                                                    | No user accounts in the prototype.                                                                                 |
| Hosting            | To confirm                                              | Needs a host for the static frontend and the FastAPI backend, so judges can try it.                                |

## System Boundaries

Backend:

- `app/ingest` — The only module that talks to Carbon Mapper (or the UNEP CSV). Fetches plumes and source-level data, maps them to our detection model, stores a snapshot in SQLite. It records the source and the fetch time for every record. It never invents a missing field.
- `app/models` — Pydantic models for detections, assumptions, triage results and lifecycle entries. Missing source values are `None`, never defaulted.
- `app/triage` — Pure functions. Takes a detection and a set of assumptions, returns a recommendation, the rules that fired, the unknowns, and the expected-value estimate. It does not read or write the database.
- `app/lifecycle` — Owns stage transitions and the lifecycle log. It is the only place that can change a record's stage, and it enforces the stage rules in the Invariants.
- `app/export` — Builds the exported record (JSON and a printable summary) from stored data. Read-only.
- `app/api` — FastAPI routes. Thin layer that calls the modules above.

Frontend:

- `src/map` — The map view, point layer, stage colours and filters.
- `src/detail` — The detection detail panel: source fields, persistence and null-detect context, and "not provided" display.
- `src/triage` — Shows the recommendation, the reasoning panel and the unknowns list.
- `src/assumptions` — Editable assumptions, each with an evidence label. Changing one recalls the estimate from the backend.
- `src/lifecycle` — The guided forms and timeline for dispatch, confirmation, repair and validation.
- `src/compare` — The before-and-after demonstration.
- `src/ui` — Shared components, layout, the simulated-data label and the limitations page.
- `src/lib` — The API client and small shared helpers. It holds no triage logic.

## Screens and Routes

| Route            | Screen                                                          |
| ---------------- | --------------------------------------------------------------- |
| `/`              | Map of detections with filters                                  |
| `/detection/:id` | Detail panel, recommendation, lifecycle log and export          |
| `/compare`       | Before-and-after demonstration                                  |
| `/assumptions`   | All assumptions with evidence labels (also editable per record) |
| `/limitations`   | Limitations and data sources                                    |

## API Endpoints (proposed)

| Method | Path                             | Purpose                                                                                              |
| ------ | -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| GET    | `/api/detections`                | List cached detections, with filters (date, region, sector, instrument).                             |
| GET    | `/api/detections/{id}`           | One detection with source fields and persistence context.                                            |
| POST   | `/api/detections/{id}/triage`    | Run triage with the given assumptions. Returns the recommendation, reasoning, unknowns and estimate. |
| POST   | `/api/detections/{id}/lifecycle` | Add a lifecycle entry (dispatch, confirmation, repair, validation).                                  |
| GET    | `/api/detections/{id}/export`    | Export the full record (JSON, printable).                                                            |
| GET    | `/api/compare`                   | Before-and-after results for the demo set.                                                           |
| POST   | `/api/ingest/refresh`            | Re-fetch public data into the cache (development use).                                               |

## Data Model (proposed)

- **Detection**: plume ID, gas, latitude and longitude, observation timestamp, instrument or platform, emission rate and uncertainty (nullable), wind speed and direction (nullable), sector (nullable), publication time, data source (Carbon Mapper or UNEP), fetch time.
- **SourceContext**: persistence, number of positive detects, number of null detects, where available. All nullable.
- **Assumption**: name, value, unit, evidence label, source reference (nullable), set by (default or user).
- **TriageResult**: recommendation, rules fired, unknowns, expected-value estimate, assumptions used, label "model estimate".
- **LifecycleEntry**: detection ID, stage, date, details (crew method, outcome, repair type, survey result), entered by user, flag whether simulated.
- **Stage**: Indication, Confirmation, Repair, Validation.

## Third-Party Resources

| Resource                                | Where it comes from           | Used for                                           |
| --------------------------------------- | ----------------------------- | -------------------------------------------------- |
| Carbon Mapper Data API                  | `api.carbonmapper.org`        | Plume and source data. Non-commercial terms apply. |
| UNEP Eye on Methane downloads           | `methanedata.unep.org`        | Backup dataset. Licence to verify.                 |
| Basemap tiles                           | To confirm                    | Background map. Attribution required.              |
| Fonts and icons                         | To confirm                    | Look and feel only.                                |
| React, React Router, Tailwind, MapLibre | npm packages, bundled by Vite | The frontend.                                      |
| FastAPI, Pydantic, SQLite driver        | PyPI packages                 | The backend.                                       |

Rules for these resources:

- The Carbon Mapper API key, if one is needed, lives only on the backend and is never sent to the browser or committed to the repository.
- The backend caches a snapshot of public data in SQLite, so the demo still works if the API is slow or blocked during judging.
- Carbon Mapper and UNEP are credited on the project page and in the export, and the project stays non-commercial.
- Public detections are historical, released about 30 days after acquisition. The app never presents them as live.
- Third-party map, font and asset hosts receive the visitor's IP address and browser details, as any hosted asset does. They do not receive lifecycle entries or assumptions.

## Storage Model

- **SQLite on the backend**: Cached public detections, assumptions, triage results and lifecycle entries. This is a single demo database with no user accounts.
- **Browser**: Only transient UI state (selected point, filters). No local storage of lifecycle data.
- **Seed data**: A prepared set of about ten real public detections plus clearly labeled simulated lifecycle entries, so the demo and the before-and-after comparison are reproducible.
- **No private data**: The prototype stores no operator data, sensor data or personal data.

## Auth and Access Model

- There is no sign-in. The app is public and anonymous, and the demo database is shared.
- Anyone using the demo can add lifecycle entries to the demo data. This is acceptable for a prototype, and the project page should say so. A reset endpoint or seed script restores the demo data.
- Write endpoints are limited to the lifecycle and triage routes. Public source data is read-only in the app.

## Invariants

1. Source data is never invented. If Carbon Mapper does not provide a value, the field is `None` in the backend and shows "not provided" in the interface. No confidence scores or emission estimates are created by the app.
2. A record's stage changes only through `app/lifecycle`. A record reaches Validation only when a follow-up survey entry exists. A repair entry alone never marks a leak as stopped.
3. A detection is an indication until a crew confirmation entry exists. The app never calls an unconfirmed detection a leak.
4. Concentration measurements and emission rates are separate fields and are never converted into each other.
5. An instantaneous emission estimate is displayed as a single-observation value and is never scaled into an annual or total figure.
6. Every triage output carries the label "model estimate", the assumptions used, and each assumption's evidence label. Default assumptions are labeled hypotheses until a source is attached.
7. Reductions count toward the impact estimate only for records at Validation. Simulated entries are flagged and labeled everywhere they appear, including exports.
8. The triage module is deterministic and reads only the detection and the assumptions it is given. AI output is never an input to the stage, the recommendation or the estimate.
9. Every detection shows its data source and fetch time, and the export carries the same attribution.
10. The API key, if any, is never exposed to the browser or the repository.
11. The app presents public data as historical, with the roughly 30-day release delay stated, and never as a live feed.

## Historical Proposed Architecture — superseded by verified implementation above

The following section is retained as a planning snapshot. It must not override the verified Next.js/Express architecture at the top.

### Current stack

| Layer                 | Technology                                  | Role                                                                   |
| --------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| Frontend framework    | Next.js 13 Pages Router + React 18          | Workflow routes, server/custom API integration and client lifecycle UI |
| Language              | TypeScript 5                                | Strict frontend and server-side application types                      |
| Styling               | Sass modules                                | Page, form, navigation and responsive styles                           |
| State                 | Zustand                                     | Temporary UI/workflow state and session-backed lifecycle drafts        |
| Server                | Express inside `server.ts`                  | Custom Next.js server, API proxy and lifecycle routes                  |
| External data         | Carbon Mapper, NASA EMIT, UNEP MARS         | Public satellite evidence and historical plume investigation           |
| AI                    | Gemini-compatible server endpoint           | Contextual repair guidance only; never stage or verdict decisions      |
| Lifecycle persistence | JSON files under `.data/lifecycle`          | Single prototype record storage through `/api/lifecycle/:id`           |
| Map                   | MapLibre GL JS / existing legacy dashboard  | Public plume map and source selection                                  |
| Basemap               | CARTO, ArcGIS or the selected runtime style | Historical public map background                                       |

### Verified routes

| Route           | Purpose                                           |
| --------------- | ------------------------------------------------- |
| `/`             | Map and public detection indication               |
| `/confirmation` | Satellite comparison and field confirmation       |
| `/repair`       | Repair/deferral record and post-repair evidence   |
| `/validation`   | Ground/satellite validation and reviewer sign-off |

### Verified API routes

| Method   | Path                          | Purpose                                   |
| -------- | ----------------------------- | ----------------------------------------- |
| GET      | `/api/health`                 | Server health                             |
| GET/POST | `/api/investigate/run`        | Run multi-source plume investigation      |
| GET/POST | `/api/investigate/emit`       | NASA EMIT investigation                   |
| GET/POST | `/api/investigate/mars`       | UNEP MARS investigation                   |
| GET/POST | `/api/investigate/historical` | Carbon Mapper historical investigation    |
| GET/PUT  | `/api/lifecycle/:id`          | Load/save lifecycle record                |
| POST     | `/api/ai/guidance`            | Server-only AI contextual repair guidance |
| GET      | `/api/geocoding`              | Photon geocoding proxy                    |
| GET/POST | `/api/v1/*`                   | Carbon Mapper proxy                       |

### Current lifecycle boundaries

- `src/lifecycle/` owns lifecycle types, stage transition rules and validation rules.
- `src/store/useLifecycleStore/` owns the client lifecycle record and server synchronization draft.
- `server.ts` exposes lifecycle persistence, investigation APIs and AI guidance.
- Confirmation is the only screen that saves a confirmation outcome and may unlock Repair.
- Repair is the only screen that saves repair/deferral and post-repair evidence.
- Validation derives and exports the overall verdict from available evidence.

### Still proposed or incomplete

- SQLite cached detection storage.
- FastAPI/Pydantic backend (not currently used).
- UNEP CSV fallback.
- `/compare`, `/assumptions` and `/limitations` routes.
- Editable triage assumptions and expected-value recommendation.
- Seed/reset scripts and reproducible demo records.
- Production-managed persistence and hosting.

## Stack

| Layer              | Technology                                              | Role                                                                                                               |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Frontend framework | Vite + TypeScript                                       | Builds the client-side web app.                                                                                    |
| UI                 | React 18                                                | Screens, state, the map view, the detail panel and the lifecycle log.                                              |
| Routing            | React Router 6                                          | Moves between screens. Detection IDs may appear in the URL, since they are public data.                            |
| Styling            | Tailwind CSS 3                                          | Utility classes. Colour tokens, including one colour per lifecycle stage, live in the Tailwind config.             |
| Map                | A web mapping library (MapLibre GL JS proposed)         | Draws detections as points, colored by stage, with click-to-select. To confirm.                                    |
| Basemap tiles      | A public tile provider (to confirm)                     | Background map only. Must allow our usage and be credited.                                                         |
| Backend            | FastAPI (Python)                                        | Fetches and caches public detections, runs triage, stores lifecycle entries, builds exports.                       |
| Data validation    | Pydantic                                                | Typed models for detections, assumptions and lifecycle entries.                                                    |
| Database           | SQLite                                                  | Stores cached detections, assumptions, decisions and lifecycle entries. Single-tenant demo database.               |
| Primary data       | Carbon Mapper Data API                                  | Public plume detections and source-level persistence data. API access may require a free account. To confirm.      |
| Backup data        | UNEP IMEO Eye on Methane CSV downloads                  | Fallback if the Carbon Mapper API is unusable. Licence to verify.                                                  |
| Triage logic       | Plain Python rules plus a small expected-value function | Produces the recommendation. No AI is required for this.                                                           |
| AI (optional)      | A language model, only if time allows                   | Plain-language explanation of a record. It never sets a stage, a confidence value or a recommendation. To confirm. |
| Auth               | None                                                    | No user accounts in the prototype.                                                                                 |
| Hosting            | To confirm                                              | Needs a host for the static frontend and the FastAPI backend, so judges can try it.                                |

## System Boundaries

Backend:

- `app/ingest` — The only module that talks to Carbon Mapper (or the UNEP CSV). Fetches plumes and source-level data, maps them to our detection model, stores a snapshot in SQLite. It records the source and the fetch time for every record. It never invents a missing field.
- `app/models` — Pydantic models for detections, assumptions, triage results and lifecycle entries. Missing source values are `None`, never defaulted.
- `app/triage` — Pure functions. Takes a detection and a set of assumptions, returns a recommendation, the rules that fired, the unknowns, and the expected-value estimate. It does not read or write the database.
- `app/lifecycle` — Owns stage transitions and the lifecycle log. It is the only place that can change a record's stage, and it enforces the stage rules in the Invariants.
- `app/export` — Builds the exported record (JSON and a printable summary) from stored data. Read-only.
- `app/api` — FastAPI routes. Thin layer that calls the modules above.

Frontend:

- `src/map` — The map view, point layer, stage colours and filters.
- `src/detail` — The detection detail panel: source fields, persistence and null-detect context, and "not provided" display.
- `src/triage` — Shows the recommendation, the reasoning panel and the unknowns list.
- `src/assumptions` — Editable assumptions, each with an evidence label. Changing one recalls the estimate from the backend.
- `src/lifecycle` — The guided forms and timeline for dispatch, confirmation, repair and validation.
- `src/compare` — The before-and-after demonstration.
- `src/ui` — Shared components, layout, the simulated-data label and the limitations page.
- `src/lib` — The API client and small shared helpers. It holds no triage logic.

## Screens and Routes

| Route            | Screen                                                          |
| ---------------- | --------------------------------------------------------------- |
| `/`              | Map of detections with filters                                  |
| `/detection/:id` | Detail panel, recommendation, lifecycle log and export          |
| `/compare`       | Before-and-after demonstration                                  |
| `/assumptions`   | All assumptions with evidence labels (also editable per record) |
| `/limitations`   | Limitations and data sources                                    |

## API Endpoints (proposed)

| Method | Path                             | Purpose                                                                                              |
| ------ | -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| GET    | `/api/detections`                | List cached detections, with filters (date, region, sector, instrument).                             |
| GET    | `/api/detections/{id}`           | One detection with source fields and persistence context.                                            |
| POST   | `/api/detections/{id}/triage`    | Run triage with the given assumptions. Returns the recommendation, reasoning, unknowns and estimate. |
| POST   | `/api/detections/{id}/lifecycle` | Add a lifecycle entry (dispatch, confirmation, repair, validation).                                  |
| GET    | `/api/detections/{id}/export`    | Export the full record (JSON, printable).                                                            |
| GET    | `/api/compare`                   | Before-and-after results for the demo set.                                                           |
| POST   | `/api/ingest/refresh`            | Re-fetch public data into the cache (development use).                                               |

## Data Model (proposed)

- **Detection**: plume ID, gas, latitude and longitude, observation timestamp, instrument or platform, emission rate and uncertainty (nullable), wind speed and direction (nullable), sector (nullable), publication time, data source (Carbon Mapper or UNEP), fetch time.
- **SourceContext**: persistence, number of positive detects, number of null detects, where available. All nullable.
- **Assumption**: name, value, unit, evidence label, source reference (nullable), set by (default or user).
- **TriageResult**: recommendation, rules fired, unknowns, expected-value estimate, assumptions used, label "model estimate".
- **LifecycleEntry**: detection ID, stage, date, details (crew method, outcome, repair type, survey result), entered by user, flag whether simulated.
- **Stage**: Indication, Confirmation, Repair, Validation.

## Third-Party Resources

| Resource                                | Where it comes from           | Used for                                           |
| --------------------------------------- | ----------------------------- | -------------------------------------------------- |
| Carbon Mapper Data API                  | `api.carbonmapper.org`        | Plume and source data. Non-commercial terms apply. |
| UNEP Eye on Methane downloads           | `methanedata.unep.org`        | Backup dataset. Licence to verify.                 |
| Basemap tiles                           | To confirm                    | Background map. Attribution required.              |
| Fonts and icons                         | To confirm                    | Look and feel only.                                |
| React, React Router, Tailwind, MapLibre | npm packages, bundled by Vite | The frontend.                                      |
| FastAPI, Pydantic, SQLite driver        | PyPI packages                 | The backend.                                       |

Rules for these resources:

- The Carbon Mapper API key, if one is needed, lives only on the backend and is never sent to the browser or committed to the repository.
- The backend caches a snapshot of public data in SQLite, so the demo still works if the API is slow or blocked during judging.
- Carbon Mapper and UNEP are credited on the project page and in the export, and the project stays non-commercial.
- Public detections are historical, released about 30 days after acquisition. The app never presents them as live.
- Third-party map, font and asset hosts receive the visitor's IP address and browser details, as any hosted asset does. They do not receive lifecycle entries or assumptions.

## Storage Model

- **SQLite on the backend**: Cached public detections, assumptions, triage results and lifecycle entries. This is a single demo database with no user accounts.
- **Browser**: Only transient UI state (selected point, filters). No local storage of lifecycle data.
- **Seed data**: A prepared set of about ten real public detections plus clearly labeled simulated lifecycle entries, so the demo and the before-and-after comparison are reproducible.
- **No private data**: The prototype stores no operator data, sensor data or personal data.

## Auth and Access Model

- There is no sign-in. The app is public and anonymous, and the demo database is shared.
- Anyone using the demo can add lifecycle entries to the demo data. This is acceptable for a prototype, and the project page should say so. A reset endpoint or seed script restores the demo data.
- Write endpoints are limited to the lifecycle and triage routes. Public source data is read-only in the app.

## Invariants

1. Source data is never invented. If Carbon Mapper does not provide a value, the field is `None` in the backend and shows "not provided" in the interface. No confidence scores or emission estimates are created by the app.
2. A record's stage changes only through `app/lifecycle`. A record reaches Validation only when a follow-up survey entry exists. A repair entry alone never marks a leak as stopped.
3. A detection is an indication until a crew confirmation entry exists. The app never calls an unconfirmed detection a leak.
4. Concentration measurements and emission rates are separate fields and are never converted into each other.
5. An instantaneous emission estimate is displayed as a single-observation value and is never scaled into an annual or total figure.
6. Every triage output carries the label "model estimate", the assumptions used, and each assumption's evidence label. Default assumptions are labeled hypotheses until a source is attached.
7. Reductions count toward the impact estimate only for records at Validation. Simulated entries are flagged and labeled everywhere they appear, including exports.
8. The triage module is deterministic and reads only the detection and the assumptions it is given. AI output is never an input to the stage, the recommendation or the estimate.
9. Every detection shows its data source and fetch time, and the export carries the same attribution.
10. The API key, if any, is never exposed to the browser or the repository.
11. The app presents public data as historical, with the roughly 30-day release delay stated, and never as a live feed.

## Historical Proposed Architecture — superseded by verified implementation above

The following section is retained as a planning snapshot. It must not override the verified Next.js/Express architecture at the top.

### Current stack

| Layer                 | Technology                                  | Role                                                                   |
| --------------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| Frontend framework    | Next.js 13 Pages Router + React 18          | Workflow routes, server/custom API integration and client lifecycle UI |
| Language              | TypeScript 5                                | Strict frontend and server-side application types                      |
| Styling               | Sass modules                                | Page, form, navigation and responsive styles                           |
| State                 | Zustand                                     | Temporary UI/workflow state and session-backed lifecycle drafts        |
| Server                | Express inside `server.ts`                  | Custom Next.js server, API proxy and lifecycle routes                  |
| External data         | Carbon Mapper, NASA EMIT, UNEP MARS         | Public satellite evidence and historical plume investigation           |
| AI                    | Gemini-compatible server endpoint           | Contextual repair guidance only; never stage or verdict decisions      |
| Lifecycle persistence | JSON files under `.data/lifecycle`          | Single prototype record storage through `/api/lifecycle/:id`           |
| Map                   | MapLibre GL JS / existing legacy dashboard  | Public plume map and source selection                                  |
| Basemap               | CARTO, ArcGIS or the selected runtime style | Historical public map background                                       |

### Verified routes

| Route           | Purpose                                           |
| --------------- | ------------------------------------------------- |
| `/`             | Map and public detection indication               |
| `/confirmation` | Satellite comparison and field confirmation       |
| `/repair`       | Repair/deferral record and post-repair evidence   |
| `/validation`   | Ground/satellite validation and reviewer sign-off |

### Verified API routes

| Method   | Path                          | Purpose                                   |
| -------- | ----------------------------- | ----------------------------------------- |
| GET      | `/api/health`                 | Server health                             |
| GET/POST | `/api/investigate/run`        | Run multi-source plume investigation      |
| GET/POST | `/api/investigate/emit`       | NASA EMIT investigation                   |
| GET/POST | `/api/investigate/mars`       | UNEP MARS investigation                   |
| GET/POST | `/api/investigate/historical` | Carbon Mapper historical investigation    |
| GET/PUT  | `/api/lifecycle/:id`          | Load/save lifecycle record                |
| POST     | `/api/ai/guidance`            | Server-only AI contextual repair guidance |
| GET      | `/api/geocoding`              | Photon geocoding proxy                    |
| GET/POST | `/api/v1/*`                   | Carbon Mapper proxy                       |

### Current lifecycle boundaries

- `src/lifecycle/` owns lifecycle types, stage transition rules and validation rules.
- `src/store/useLifecycleStore/` owns the client lifecycle record and server synchronization draft.
- `server.ts` exposes lifecycle persistence, investigation APIs and AI guidance.
- Confirmation is the only screen that saves a confirmation outcome and may unlock Repair.
- Repair is the only screen that saves repair/deferral and post-repair evidence.
- Validation derives and exports the overall verdict from available evidence.

### Still proposed or incomplete

- SQLite cached detection storage.
- FastAPI/Pydantic backend (not currently used).
- UNEP CSV fallback.
- `/compare`, `/assumptions` and `/limitations` routes.
- Editable triage assumptions and expected-value recommendation.
- Seed/reset scripts and reproducible demo records.
- Production-managed persistence and hosting.

## Stack

| Layer              | Technology                                              | Role                                                                                                               |
| ------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Frontend framework | Vite + TypeScript                                       | Builds the client-side web app.                                                                                    |
| UI                 | React 18                                                | Screens, state, the map view, the detail panel and the lifecycle log.                                              |
| Routing            | React Router 6                                          | Moves between screens. Detection IDs may appear in the URL, since they are public data.                            |
| Styling            | Tailwind CSS 3                                          | Utility classes. Colour tokens, including one colour per lifecycle stage, live in the Tailwind config.             |
| Map                | A web mapping library (MapLibre GL JS proposed)         | Draws detections as points, colored by stage, with click-to-select. To confirm.                                    |
| Basemap tiles      | A public tile provider (to confirm)                     | Background map only. Must allow our usage and be credited.                                                         |
| Backend            | FastAPI (Python)                                        | Fetches and caches public detections, runs triage, stores lifecycle entries, builds exports.                       |
| Data validation    | Pydantic                                                | Typed models for detections, assumptions and lifecycle entries.                                                    |
| Database           | SQLite                                                  | Stores cached detections, assumptions, decisions and lifecycle entries. Single-tenant demo database.               |
| Primary data       | Carbon Mapper Data API                                  | Public plume detections and source-level persistence data. API access may require a free account. To confirm.      |
| Backup data        | UNEP IMEO Eye on Methane CSV downloads                  | Fallback if the Carbon Mapper API is unusable. Licence to verify.                                                  |
| Triage logic       | Plain Python rules plus a small expected-value function | Produces the recommendation. No AI is required for this.                                                           |
| AI (optional)      | A language model, only if time allows                   | Plain-language explanation of a record. It never sets a stage, a confidence value or a recommendation. To confirm. |
| Auth               | None                                                    | No user accounts in the prototype.                                                                                 |
| Hosting            | To confirm                                              | Needs a host for the static frontend and the FastAPI backend, so judges can try it.                                |

## System Boundaries

Backend:

- `app/ingest` — The only module that talks to Carbon Mapper (or the UNEP CSV). Fetches plumes and source-level data, maps them to our detection model, stores a snapshot in SQLite. It records the source and the fetch time for every record. It never invents a missing field.
- `app/models` — Pydantic models for detections, assumptions, triage results and lifecycle entries. Missing source values are `None`, never defaulted.
- `app/triage` — Pure functions. Takes a detection and a set of assumptions, returns a recommendation, the rules that fired, the unknowns, and the expected-value estimate. It does not read or write the database.
- `app/lifecycle` — Owns stage transitions and the lifecycle log. It is the only place that can change a record's stage, and it enforces the stage rules in the Invariants.
- `app/export` — Builds the exported record (JSON and a printable summary) from stored data. Read-only.
- `app/api` — FastAPI routes. Thin layer that calls the modules above.

Frontend:

- `src/map` — The map view, point layer, stage colours and filters.
- `src/detail` — The detection detail panel: source fields, persistence and null-detect context, and "not provided" display.
- `src/triage` — Shows the recommendation, the reasoning panel and the unknowns list.
- `src/assumptions` — Editable assumptions, each with an evidence label. Changing one recalls the estimate from the backend.
- `src/lifecycle` — The guided forms and timeline for dispatch, confirmation, repair and validation.
- `src/compare` — The before-and-after demonstration.
- `src/ui` — Shared components, layout, the simulated-data label and the limitations page.
- `src/lib` — The API client and small shared helpers. It holds no triage logic.

## Screens and Routes

| Route            | Screen                                                          |
| ---------------- | --------------------------------------------------------------- |
| `/`              | Map of detections with filters                                  |
| `/detection/:id` | Detail panel, recommendation, lifecycle log and export          |
| `/compare`       | Before-and-after demonstration                                  |
| `/assumptions`   | All assumptions with evidence labels (also editable per record) |
| `/limitations`   | Limitations and data sources                                    |

## API Endpoints (proposed)

| Method | Path                             | Purpose                                                                                              |
| ------ | -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| GET    | `/api/detections`                | List cached detections, with filters (date, region, sector, instrument).                             |
| GET    | `/api/detections/{id}`           | One detection with source fields and persistence context.                                            |
| POST   | `/api/detections/{id}/triage`    | Run triage with the given assumptions. Returns the recommendation, reasoning, unknowns and estimate. |
| POST   | `/api/detections/{id}/lifecycle` | Add a lifecycle entry (dispatch, confirmation, repair, validation).                                  |
| GET    | `/api/detections/{id}/export`    | Export the full record (JSON, printable).                                                            |
| GET    | `/api/compare`                   | Before-and-after results for the demo set.                                                           |
| POST   | `/api/ingest/refresh`            | Re-fetch public data into the cache (development use).                                               |

## Data Model (proposed)

- **Detection**: plume ID, gas, latitude and longitude, observation timestamp, instrument or platform, emission rate and uncertainty (nullable), wind speed and direction (nullable), sector (nullable), publication time, data source (Carbon Mapper or UNEP), fetch time.
- **SourceContext**: persistence, number of positive detects, number of null detects, where available. All nullable.
- **Assumption**: name, value, unit, evidence label, source reference (nullable), set by (default or user).
- **TriageResult**: recommendation, rules fired, unknowns, expected-value estimate, assumptions used, label "model estimate".
- **LifecycleEntry**: detection ID, stage, date, details (crew method, outcome, repair type, survey result), entered by user, flag whether simulated.
- **Stage**: Indication, Confirmation, Repair, Validation.

## Third-Party Resources

| Resource                                | Where it comes from           | Used for                                           |
| --------------------------------------- | ----------------------------- | -------------------------------------------------- |
| Carbon Mapper Data API                  | `api.carbonmapper.org`        | Plume and source data. Non-commercial terms apply. |
| UNEP Eye on Methane downloads           | `methanedata.unep.org`        | Backup dataset. Licence to verify.                 |
| Basemap tiles                           | To confirm                    | Background map. Attribution required.              |
| Fonts and icons                         | To confirm                    | Look and feel only.                                |
| React, React Router, Tailwind, MapLibre | npm packages, bundled by Vite | The frontend.                                      |
| FastAPI, Pydantic, SQLite driver        | PyPI packages                 | The backend.                                       |

Rules for these resources:

- The Carbon Mapper API key, if one is needed, lives only on the backend and is never sent to the browser or committed to the repository.
- The backend caches a snapshot of public data in SQLite, so the demo still works if the API is slow or blocked during judging.
- Carbon Mapper and UNEP are credited on the project page and in the export, and the project stays non-commercial.
- Public detections are historical, released about 30 days after acquisition. The app never presents them as live.
- Third-party map, font and asset hosts receive the visitor's IP address and browser details, as any hosted asset does. They do not receive lifecycle entries or assumptions.

## Storage Model

- **SQLite on the backend**: Cached public detections, assumptions, triage results and lifecycle entries. This is a single demo database with no user accounts.
- **Browser**: Only transient UI state (selected point, filters). No local storage of lifecycle data.
- **Seed data**: A prepared set of about ten real public detections plus clearly labeled simulated lifecycle entries, so the demo and the before-and-after comparison are reproducible.
- **No private data**: The prototype stores no operator data, sensor data or personal data.

## Auth and Access Model

- There is no sign-in. The app is public and anonymous, and the demo database is shared.
- Anyone using the demo can add lifecycle entries to the demo data. This is acceptable for a prototype, and the project page should say so. A reset endpoint or seed script restores the demo data.
- Write endpoints are limited to the lifecycle and triage routes. Public source data is read-only in the app.

## Invariants

1. Source data is never invented. If Carbon Mapper does not provide a value, the field is `None` in the backend and shows "not provided" in the interface. No confidence scores or emission estimates are created by the app.
2. A record's stage changes only through `app/lifecycle`. A record reaches Validation only when a follow-up survey entry exists. A repair entry alone never marks a leak as stopped.
3. A detection is an indication until a crew confirmation entry exists. The app never calls an unconfirmed detection a leak.
4. Concentration measurements and emission rates are separate fields and are never converted into each other.
5. An instantaneous emission estimate is displayed as a single-observation value and is never scaled into an annual or total figure.
6. Every triage output carries the label "model estimate", the assumptions used, and each assumption's evidence label. Default assumptions are labeled hypotheses until a source is attached.
7. Reductions count toward the impact estimate only for records at Validation. Simulated entries are flagged and labeled everywhere they appear, including exports.
8. The triage module is deterministic and reads only the detection and the assumptions it is given. AI output is never an input to the stage, the recommendation or the estimate.
9. Every detection shows its data source and fetch time, and the export carries the same attribution.
10. The API key, if any, is never exposed to the browser or the repository.
11. The app presents public data as historical, with the roughly 30-day release delay stated, and never as a live feed.

## Complexity cleanup

- `src/lifecycle/workflow.ts` is the single workflow route/step/fallback configuration.
- `src/types/apiSchemas.ts` validates lifecycle and investigation responses.
- Legacy `useRepairStore` and `useValidationStore` stores are removed because no active component uses them.
- The lifecycle client store remains a temporary browser-backed draft plus server synchronization; it is not production database persistence.
- Confirmation fields never substitute an invented location label. Missing source/proximity location text uses `Not provided`.
