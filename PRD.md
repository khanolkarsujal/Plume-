# Product Requirements Document (PRD) — Plume

## 1. Product Purpose and Intended Users

Plume is a spec-driven methane lifecycle prototype built for the Green Shift Hacks deadline (Dec 11, 2026). It displays public methane plume detections, supports a transparent field-dispatch decision, records the four-stage lifecycle (`Indication`, `Confirmation`, `Repair`, `Validation`) described by Daniel Zimmerle (Colorado State University, METEC), and exports a defensible audit record. It complements—and does not replace—existing operator maintenance systems.

### Intended Users
- **Methane / Emissions Analysts & Dispatchers**: Review public satellite plume detections, compare multi-source satellite evidence, and decide whether to dispatch field crews.
- **Field Technicians & Maintenance Professionals**: Conduct on-site inspections, confirm or rule out active leaks, document equipment/defects, perform or defer repairs, and record post-repair measurements.
- **Compliance & Environmental Reviewers**: Audit before/after ground and satellite evidence, issue final validation verdicts, and export defensible JSON/printable records.

---

## 2. Responsibilities of the Four Screens

| Screen | Route | Stage | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **Screen 1: Map & Indication** | `/` | `Indication` | Primary map-first view of public methane plume detections. Displays plume location, source attribution, fetch timestamp, historical-data notice, and a keyboard-accessible list. Allows selecting a plume to start Confirmation. |
| **Screen 2: Confirmation** | `/confirmation` | `Confirmation` | Summarizes the selected public plume, compares satellite evidence (Carbon Mapper, NASA EMIT, UNEP MARS), shows source status and missing evidence, captures field confirmation inspection & decision, and previews the handoff to Repair. |
| **Screen 3: Repair** | `/repair` | `Repair` | Unlocked only after a confirmed active leak. Captures field inspection, equipment/defect details, repair work or documented deferral, static safety checks, deterministic impact estimates, optional server-side AI contextual explanation, and post-repair measurements. |
| **Screen 4: Validation** | `/validation` | `Validation` | Unlocked only after repair details and post-repair evidence status are saved. Compares before/after ground measurements and satellite follow-up observations, derives the overall validation verdict, captures reviewer sign-off, and exports the JSON report. |

---

## 3. Lifecycle Transitions and Prerequisites

### State Machine
1. **Indication → Confirmation**: Available when a public plume detection is selected on Screen 1.
2. **Confirmation → Repair**: Allowed **only** after a valid field confirmation outcome (`Confirmed active leak`) is saved in the lifecycle record.
3. **Repair → Validation**: Allowed **only** after repair details (or documented deferral) and post-repair evidence status are saved.
4. **Validation Outcomes**: `Verified`, `Partly verified`, `Not verified`, or `Needs data`.

### Navigation & Invariants
- Direct route navigation to `/repair` or `/validation` must be blocked when preceding prerequisites are missing.
- Workflow navigation must clearly display **completed**, **current**, and **blocked** states.
- Stage transitions and verdict calculations must live in dedicated lifecycle/validation modules, **never** inside presentation components.

---

## 4. Evidence Models

### Satellite Evidence
- **Sources**: Carbon Mapper (public proxy), NASA EMIT, and UNEP MARS.
- **Fields**: Source name, detection status (`detected`, `no_detection`, `no_usable_data`, `source_failure`), acquisition timestamp, fetch timestamp, coordinates (`longitude`, `latitude` at ingestion; displayed as `latitude, longitude` in text UI), emission rate (`kg/hr`) or concentration, uncertainty, and wind speed (`m/s`) where provided.
- **Independence**: NASA EMIT, UNEP MARS, and Carbon Mapper statuses and reasons are tracked and displayed independently.

### Field Confirmation Evidence
- Inspection date, technician/author, inspection method (e.g., optical gas imaging, handheld detector), field outcome (`Confirmed active leak`, `Not active at the time of the visit`, `False positive`, or `Unable to determine`), and supporting notes.

### Repair & Post-Repair Evidence
- Equipment type, defect description, inspection date, technician, repair action or documented deferral rationale, and maintenance-professional review gate.
- Explicit safety acknowledgement that site permits and manufacturer procedures take precedence.
- Post-repair measurement: method, date, numeric value (required for measured resolution claims), and units.
- Satellite follow-up observations evaluated against a strict cutoff date after the repair or repair-check date.

---

## 5. Required, Optional, and Unavailable Data States

- **Missing Source Values**: Any field not supplied by Carbon Mapper, NASA EMIT, or UNEP MARS must remain `null` in data and display `"Not provided"` in the UI. Never invent zeros or placeholder numbers.
- **Source & Data States**: UI must explicitly distinguish between:
  - `Detected`
  - `No detection`
  - `No usable data`
  - `Source failure` (with loading, partial, error, and retry states)
- **Fallback**: If a live source fails, serve the cached snapshot explicitly and never present partial data as complete.

---

## 6. AI Behavior and Prohibited AI Decisions

AI is used **only on the server** for contextual, plain-language explanations (e.g., summarizing repair context).

### Required AI Response Schema
- Plain-language summary
- Evidence used
- Missing information
- Safety cautions
- Referenced sources
- Cached/recorded **only** as generated guidance, never as a lifecycle verdict.

### Prohibited AI Decisions
The AI must **never**:
- Confirm a leak.
- Change a lifecycle stage.
- Record a measurement.
- Choose a validation outcome.
- Calculate methane reduction or financial payback.
- Replace manufacturer instructions or site safety procedures.
- Invent EPA, IEA, or technical citations.

Static repair knowledge (`src/utils/repair/repairKnowledge.ts`) and deterministic impact calculations (`src/utils/repair/repairEstimates.ts`) remain reviewable code and must not be delegated to generative text.

---

## 7. API Ownership and Environment Variables

- **Server-Side Ownership**: The Next.js/Express server owns all external API calls (Carbon Mapper proxy, NASA EMIT, UNEP MARS, and the server-only AI endpoint).
- **Environment Variables**: API keys must remain in server-side `.env` variables and must **never** be exposed via `NEXT_PUBLIC_*`, logged, returned to the browser, or committed.
- **`.env.example`**: Must document required server-side variables without secret-looking placeholder values.

---

## 8. Source Attribution and Historical-Data Limitations

- Every detection must display its **source attribution** and **fetch timestamp**.
- Public satellite data is **historical** (released ~30 days after acquisition) and must **never** be presented as live or real-time.
- The data-status strip must never hide the historical/30-day delay notice.
- Locations are approximate; the product must never claim exact component-level identification from satellite data.
- Simulated notification delays, crew steps, or demo lifecycle entries must be clearly labeled as **simulated** everywhere, including in exports.

---

## 9. Measurement Units and Calculation Assumptions

- **Explicit Units**: Use explicit units in variable names and UI labels (e.g., `emissionRateKgHr`, `windSpeedMs`).
- **No Cross-Unit Conversion**: Concentration measurements and emission rates remain separate and are never converted into one another.
- **Single-Observation Scope**: Emission estimates describe a single observation and are never scaled into annual or total facility figures.
- **Deterministic Impact Estimates**: Methane, CO₂e, gas value, and payback estimates must display their formula, units, assumptions, and source, kept separate from field evidence.
- **Validation Compatibility**: Screen 4 may compare only compatible units and measurement methods; incompatible values must trigger mismatch warnings instead of silent comparison.

---

## 10. Export and Report Contents

The JSON report export (and printable summary) must include:
- Selected public plume and source provenance (attribution + fetch timestamp)
- Indication, Confirmation, Repair, and Validation records with timestamps and authors
- Missing fields explicitly preserved as `null` / `"Not provided"`
- Simulated-entry labels where applicable
- Reviewer identity, date, decision, and rationale

---

## 11. Accessibility and Responsive UI Requirements

- Semantic HTML first, with real `<button>`, `<a>`, `<label>`, and `<input>` elements; icon-only controls require `aria-label`.
- Meet WCAG AA contrast and provide visible keyboard focus indicators.
- Never rely on color alone for stage or provenance; include text and shape.
- Map information must also exist as a keyboard-accessible list.
- Support `prefers-reduced-motion` fallbacks.
- Load no analytics or third-party scripts beyond bundled npm assets and listed basemap/fonts/icons.

---

## 12. Non-Negotiable Out-of-Scope Behavior (Invariants)

- Missing source values stay `null` and display `"Not provided"`.
- An indication is never presented as a confirmed leak.
- A repair never proves that methane stopped.
- Validation requires sufficient follow-up evidence; a repair alone never reaches `Verified`.
- Reductions count only at Validation; never claim avoided methane or verified repair before Validation.
- Simulated or technician-entered entries remain clearly labeled.
- Impact values remain model estimates with formulas and assumptions.

---

## 13. Acceptance Criteria by Screen

- **Screen 1 (`/`)**: Map-first view loads public plumes with source attribution, fetch time, historical notice, and keyboard-accessible list; selecting a plume navigates to `/confirmation` with the plume context.
- **Screen 2 (`/confirmation`)**: Displays plume summary, independent satellite evidence statuses, loading/partial/error/retry states, and field confirmation form; persists decision to the lifecycle record; blocks `/repair` until `Confirmed active leak` is saved.
- **Screen 3 (`/repair`)**: Blocked unless `Confirmed active leak` is saved; enforces equipment, defect, inspection date, technician, repair/deferral record, safety acknowledgement, post-repair method/date/numeric value, and maintenance-professional review gate; separates deterministic impact estimates and server-side AI guidance from field evidence.
- **Screen 4 (`/validation`)**: Blocked unless repair details and post-repair evidence status are saved; compares compatible units only (warns on mismatch); prevents resolved claims from overriding conflicting measurements; derives `Verified` / `Partly verified` / `Not verified` / `Needs data` from ground + satellite rules; requires reviewer sign-off; exports complete JSON report.
