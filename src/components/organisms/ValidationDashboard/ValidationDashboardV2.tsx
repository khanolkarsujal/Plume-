"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import type { SourceStatus, ValidationRecord } from "@/lifecycle";
import type {
  FieldInspection,
  PostRepairRecord,
  RepairHandoffToValidation,
} from "@/types/repair.types";
import type {
  InvestigationRunResponse,
  SelectedPlumeContext,
} from "@/types/investigation.types";
import { useInvestigationStore } from "@/store/useInvestigationStore/useInvestigationStore";
import { useLifecycleStore } from "@/store/useLifecycleStore/useLifecycleStore";
import { useRepairStore } from "@/store/useRepairStore/useRepairStore";
import {
  useValidationStore,
  type ValidationDecision,
} from "@/store/useValidationStore/useValidationStore";
import { EQUIPMENT_OPTIONS } from "@/utils/repair/repairKnowledge";
import {
  evaluateGround,
  evaluateSatellite,
  overallOutcome,
  type GroundVerdict,
  type OverallOutcome,
} from "@/utils/validation/validationRules";
import styles from "./ValidationDashboardV2.module.scss";

const fmtDate = (iso: string | null | undefined) =>
  iso ? iso.slice(0, 10) : "Not recorded";
const fmtNum = (n: number | null, digits = 1) =>
  n === null
    ? "Not available"
    : n.toLocaleString(undefined, { maximumFractionDigits: digits });

const GroundLabels: Record<GroundVerdict, string> = {
  resolved: "Resolved",
  reduced: "Reduced, not resolved",
  not_reduced: "Not reduced",
  inconsistent: "Inconsistent, re-measure",
  insufficient: "Insufficient data",
};

const OutcomeLabels: Record<OverallOutcome, string> = {
  verified: "Verified",
  partly_verified: "Partly verified",
  not_verified: "Not verified",
  needs_data: "Needs data",
};

const InvestigationRunSchema = z
  .object({
    selectedPlume: z.object({
      plumeId: z.string(),
      sourceName: z.string(),
      latitude: z.number(),
      longitude: z.number(),
      timestamp: z.string(),
      instrumentCode: z.string(),
    }),
    searchRadiusKm: z.number(),
    investigatedAt: z.string(),
    sources: z
      .object({
        nasaEmit: z
          .object({ status: z.string(), matches: z.array(z.unknown()) })
          .passthrough(),
        unepMars: z
          .object({ status: z.string(), matches: z.array(z.unknown()) })
          .passthrough(),
        cmHistorical: z
          .object({ status: z.string(), matches: z.array(z.unknown()) })
          .passthrough(),
      })
      .passthrough(),
    conclusion: z
      .object({
        outcome: z.string(),
        explanation: z.string(),
      })
      .passthrough(),
    sourceReferences: z.array(z.unknown()),
    dataAvailabilityAndLimitations: z.array(z.string()),
  })
  .passthrough();

const DECISIONS: [ValidationDecision, string][] = [
  ["close", "Close record"],
  ["monitor", "Monitor"],
  ["reinspect", "Re-inspect"],
];

const ValidationDashboardV2 = () => {
  const legacyPayload = useRepairStore((state) => state.validationPayload);
  const lifecycleRecord = useLifecycleStore((state) => state.record);

  const payload = useMemo<RepairHandoffToValidation | null>(() => {
    if (legacyPayload) return legacyPayload;

    const indication = lifecycleRecord?.indication;
    const repair = lifecycleRecord?.repair;
    const confirmation = lifecycleRecord?.confirmation;
    if (!indication || !repair || !confirmation) return null;

    const plume: SelectedPlumeContext = {
      plumeId: indication.plumeId,
      sourceName: indication.sourceAttribution,
      latitude: indication.latitude,
      longitude: indication.longitude,
      timestamp: indication.observationTimestampUtc ?? "",
      emissionRateKgHr: indication.emissionRateKgHr,
      emissionUncertaintyKgHr: indication.uncertaintyKgHr,
      instrumentCode: "",
      instrumentLabel: "Not provided",
      platform: null,
      detectionQuality: null,
      sector: "Not provided",
      gas: "CH4",
      locationLabel: "Not provided",
      originalSourceLabel: indication.sourceAttribution,
      originalSourceUrl: "",
    };

    const inspection: FieldInspection = {
      leakFound: "yes",
      equipmentType: null,
      component: "Not recorded",
      defect: repair.defect,
      measurementValue: "",
      measurementUnit: "kg/hr",
      measurementMethod: repair.postRepairMethod ?? "",
      inspectionDate: repair.inspectionDateUtc,
      technician: repair.technician,
      notes: "",
      photos: [],
    };

    const postRepair: PostRepairRecord = {
      measurementValue:
        repair.postRepairValue === null ? "" : String(repair.postRepairValue),
      measurementUnit:
        repair.postRepairUnit === "g/hr" ||
        repair.postRepairUnit === "scfh" ||
        repair.postRepairUnit === "ppmv"
          ? repair.postRepairUnit
          : "kg/hr",
      measurementMethod: repair.postRepairMethod ?? "",
      measurementDate: repair.postRepairDateUtc ?? "",
      resolved: repair.postRepairEvidenceStatus === "recorded" ? "yes" : null,
      notes: "",
      photos: [],
    };

    return {
      plume,
      plumeDetectionDate: indication.observationTimestampUtc ?? "",
      satelliteEvidence: {
        outcome: "Insufficient data for comparison.",
        explanation:
          "Lifecycle evidence is available, but the legacy investigation conclusion was not stored.",
        supportingObservationIds: [],
        independentExternalCount: 0,
        independentHistoricalCount: 0,
        deduplicatedCount: 0,
        groundInspectionDisclaimer:
          "Agreement across remote datasets does not prove an active field leak.",
      },
      inspection,
      recommendedOptionTitle:
        repair.actionTaken === "repaired"
          ? "Repaired component"
          : "Repair deferred",
      estimateInputs: {
        repairCostUsd: "",
        gasPriceUsdPerMmbtu: "",
        leakHoursPerYear: "8760",
        expectedReductionPct: "100",
        rateBasis: "field",
      },
      estimate: {
        preRepairRateKgHr: indication.emissionRateKgHr,
        preRepairRateBasis:
          indication.emissionRateKgHr === null ? null : "satellite",
        annualMethaneReducedTonnes: null,
        annualCo2eReducedTonnes: null,
        annualGasValueUsd: null,
        paybackMonths: null,
      },
      postRepair,
      handedOffAt: lifecycleRecord.updatedAtUtc,
    };
  }, [legacyPayload, lifecycleRecord]);

  const searchRadiusKm = useInvestigationStore((state) => state.searchRadiusKm);
  const satelliteCheck = useValidationStore((state) => state.satelliteCheck);
  const satelliteCheckedAt = useValidationStore(
    (state) => state.satelliteCheckedAt,
  );
  const setSatelliteCheck = useValidationStore(
    (state) => state.setSatelliteCheck,
  );
  const signOff = useValidationStore((state) => state.signOff);
  const updateSignOff = useValidationStore((state) => state.updateSignOff);
  const saveValidation = useLifecycleStore((state) => state.saveValidation);
  const syncToServer = useLifecycleStore((state) => state.syncToServer);

  const [mounted, setMounted] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => setMounted(true), []);

  const ground = useMemo(
    () =>
      payload ? evaluateGround(payload.inspection, payload.postRepair) : null,
    [payload],
  );
  const sat = useMemo(
    () =>
      evaluateSatellite(
        satelliteCheck,
        payload?.postRepair.measurementDate ?? "",
      ),
    [satelliteCheck, payload],
  );
  const overall = ground ? overallOutcome(ground, sat) : null;

  if (!mounted) return <div className={styles.scrollHost} />;

  if (!payload || !ground || !overall) {
    return (
      <div className={styles.scrollHost}>
        <div className={styles.emptyState}>
          <span className={styles.eyebrow}>Stage 4 · Validation</span>
          <h1>No repair record is ready</h1>
          <p>
            Complete the Repair screen and add the post-repair measurement
            status before opening Validation.
          </p>
          <Link href="/repair" className={styles.secondaryButton}>
            Go to Repair
          </Link>
        </div>
      </div>
    );
  }

  const equipmentLabel =
    EQUIPMENT_OPTIONS.find(
      (option) => option.value === payload.inspection.equipmentType,
    )?.label ?? "Not recorded";
  const closingUnverified =
    signOff.decision === "close" && overall.outcome !== "verified";
  const canExport =
    signOff.decision !== null &&
    signOff.reviewer.trim() !== "" &&
    signOff.reviewDate !== "" &&
    (!closingUnverified || signOff.notes.trim() !== "");

  const runSatelliteCheck = async () => {
    if (!payload.postRepair.measurementDate) return;
    setChecking(true);
    setCheckError(null);
    try {
      const response = await fetch("/api/investigate/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          lat: payload.plume.latitude,
          lon: payload.plume.longitude,
          radiusKm: searchRadiusKm,
          timestamp: `${payload.postRepair.measurementDate}T23:59:59Z`,
          plumeId: payload.plume.plumeId,
          sourceName: payload.plume.sourceName,
          instrumentCode: payload.plume.instrumentCode,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.error ?? `Request failed (HTTP ${response.status})`,
        );
      }
      const parsed = InvestigationRunSchema.safeParse(await response.json());
      if (!parsed.success)
        throw new Error("The satellite response was incomplete or invalid.");
      setSatelliteCheck(parsed.data as unknown as InvestigationRunResponse);
    } catch (error) {
      setCheckError(
        error instanceof Error ? error.message : "Satellite check failed.",
      );
    } finally {
      setChecking(false);
    }
  };

  const buildReport = () => ({
    reportType: "Methane leak repair validation",
    generatedAt: new Date().toISOString(),
    evidenceDisclaimer:
      "Satellite observations support investigation only. They do not replace field confirmation or a repair survey.",
    plume: {
      plumeId: payload.plume.plumeId,
      latitude: payload.plume.latitude,
      longitude: payload.plume.longitude,
      detectionDate: payload.plumeDetectionDate,
      satelliteEmissionRateKgHr: payload.plume.emissionRateKgHr,
    },
    repair: {
      equipment: equipmentLabel,
      component: payload.inspection.component,
      defect: payload.inspection.defect,
      inspectionDate: payload.inspection.inspectionDate,
      technician: payload.inspection.technician,
      preRepairMeasurement: payload.inspection.measurementValue
        ? `${payload.inspection.measurementValue} ${payload.inspection.measurementUnit}`
        : null,
      preRepairMethod: payload.inspection.measurementMethod || null,
      recommendedOption: payload.recommendedOptionTitle,
      postRepairMeasurement: payload.postRepair.measurementValue
        ? `${payload.postRepair.measurementValue} ${payload.postRepair.measurementUnit}`
        : null,
      postRepairMethod: payload.postRepair.measurementMethod || null,
      postRepairDate: payload.postRepair.measurementDate,
      technicianSaysResolved: payload.postRepair.resolved,
      photoCount:
        payload.inspection.photos.length + payload.postRepair.photos.length,
    },
    validation: {
      groundVerdict: ground.verdict,
      groundBasis: ground.basis,
      changePct: ground.changePct,
      groundNotes: ground.notes,
      satelliteVerdict: sat.verdict,
      satelliteCheckedAt,
      satelliteSearchRadiusKm: searchRadiusKm,
      satelliteDetectionsAfterRepair: sat.afterRepair.map((observation) => ({
        source: observation.sourceLabel,
        date: observation.observationDate,
        distanceKm: observation.distanceKm,
        emissionRateKgHr: observation.emissionRateKgHr,
        url: observation.sourceRecordUrl,
      })),
      sourceStatuses: sat.sourceStatuses,
      overallOutcome: overall.outcome,
      headline: overall.headline,
      recommendation: overall.recommendation,
    },
    impactEstimate: payload.estimate,
    signOff,
  });

  const saveAndExport = async () => {
    if (!canExport) return;

    const lifecycleVerdict = overall.outcome;
    const satelliteEvidence = sat.sourceStatuses.map((source) => {
      const status: SourceStatus =
        source.status === "Match found"
          ? "detected"
          : source.status === "No matching observation"
            ? "no_detection"
            : source.status === "Search failed"
              ? "source_failure"
              : "no_usable_data";

      return {
        source: source.title as "Carbon Mapper" | "NASA EMIT" | "UNEP MARS",
        status,
        acquisitionTimestampUtc: sat.latestObservationDate,
        fetchTimestampUtc: satelliteCheckedAt ?? new Date().toISOString(),
        longitude: payload.plume.longitude,
        latitude: payload.plume.latitude,
        emissionRateKgHr: payload.plume.emissionRateKgHr,
        uncertaintyKgHr: payload.plume.emissionUncertaintyKgHr,
        windSpeedMs: payload.plume.windSpeedMs ?? null,
        reason: source.reason,
      };
    });

    const validation: ValidationRecord = {
      verdict:
        lifecycleVerdict === "verified"
          ? "Verified"
          : lifecycleVerdict === "partly_verified"
            ? "Partly verified"
            : lifecycleVerdict === "not_verified"
              ? "Not verified"
              : "Needs data",
      evidenceReasons: [
        ...ground.notes,
        overall.headline,
        overall.recommendation,
      ],
      satelliteFollowUp: satelliteEvidence,
      reviewerName: signOff.reviewer,
      reviewDateUtc: `${signOff.reviewDate}T00:00:00Z`,
      reviewDecision:
        signOff.decision === "reinspect" ? "re_inspect" : signOff.decision,
      reviewRationale: signOff.notes || null,
      savedAtUtc: new Date().toISOString(),
    };

    saveValidation(validation);
    await syncToServer();
    setSaved(true);

    const blob = new Blob([JSON.stringify(buildReport(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `validation-${payload.plume.plumeId}-${signOff.reviewDate}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.scrollHost}>
      <main className={styles.container}>
        <header className={`${styles.outcomeCard} ${styles[overall.outcome]}`}>
          <div>
            <span className={styles.eyebrow}>Stage 4 · Validation</span>
            <h1>{OutcomeLabels[overall.outcome]}</h1>
            <p>{overall.headline}</p>
          </div>
          <div className={styles.nextStep}>
            <span>Next step</span>
            <strong>{overall.recommendation}</strong>
          </div>
        </header>

        <div className={styles.evidenceGrid}>
          <section
            className={styles.card}
            aria-labelledby="repair-evidence-heading"
          >
            <div className={styles.cardHeader}>
              <span className={styles.stepNumber}>1</span>
              <div>
                <h2 id="repair-evidence-heading">Repair evidence</h2>
                <p>Confirmed finding and field action</p>
              </div>
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>Equipment</dt>
                <dd>{equipmentLabel}</dd>
              </div>
              <div>
                <dt>Component</dt>
                <dd>{payload.inspection.component || "Not recorded"}</dd>
              </div>
              <div>
                <dt>Defect</dt>
                <dd>{payload.inspection.defect || "Not recorded"}</dd>
              </div>
              <div>
                <dt>Inspection date</dt>
                <dd>{fmtDate(payload.inspection.inspectionDate)}</dd>
              </div>
              <div>
                <dt>Technician</dt>
                <dd>{payload.inspection.technician || "Not recorded"}</dd>
              </div>
              <div>
                <dt>Repair</dt>
                <dd>{payload.recommendedOptionTitle}</dd>
              </div>
            </dl>
          </section>

          <section className={styles.card} aria-labelledby="ground-heading">
            <div className={styles.cardHeader}>
              <span className={styles.stepNumber}>2</span>
              <div>
                <h2 id="ground-heading">Ground measurement</h2>
                <p>Before and after the repair</p>
              </div>
            </div>
            <div className={styles.comparison}>
              <div>
                <span>Before</span>
                <strong>
                  {payload.inspection.measurementValue
                    ? `${payload.inspection.measurementValue} ${payload.inspection.measurementUnit}`
                    : "Not recorded"}
                </strong>
                <small>
                  {payload.inspection.measurementMethod ||
                    "Method not recorded"}{" "}
                  · {fmtDate(payload.inspection.inspectionDate)}
                </small>
              </div>
              <div>
                <span>After</span>
                <strong>
                  {payload.postRepair.measurementValue
                    ? `${payload.postRepair.measurementValue} ${payload.postRepair.measurementUnit}`
                    : "Not recorded"}
                </strong>
                <small>
                  {payload.postRepair.measurementMethod ||
                    "Method not recorded"}{" "}
                  · {fmtDate(payload.postRepair.measurementDate)}
                </small>
              </div>
            </div>
            <div className={styles.verdictRow}>
              <div>
                <span>Result</span>
                <strong>{GroundLabels[ground.verdict]}</strong>
              </div>
              <div>
                <span>Change</span>
                <strong>
                  {ground.changePct === null
                    ? "Not calculable"
                    : `${fmtNum(ground.changePct)}%`}
                </strong>
              </div>
              <div>
                <span>Evidence basis</span>
                <strong>
                  {ground.basis === "measured"
                    ? "Measured comparison"
                    : ground.basis === "technician_report"
                      ? "Technician assessment"
                      : "None"}
                </strong>
              </div>
            </div>
            {ground.notes.length > 0 && (
              <ul
                className={styles.notesList}
                aria-label="Ground evidence notes"
              >
                {ground.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className={styles.card} aria-labelledby="satellite-heading">
          <div className={styles.cardHeaderWithAction}>
            <div className={styles.cardHeader}>
              <span className={styles.stepNumber}>3</span>
              <div>
                <h2 id="satellite-heading">Satellite follow-up</h2>
                <p>
                  Detections within {searchRadiusKm} km after{" "}
                  {fmtDate(payload.postRepair.measurementDate)}
                </p>
              </div>
            </div>
            <button
              type="button"
              className={styles.secondaryButton}
              onClick={runSatelliteCheck}
              disabled={checking || !payload.postRepair.measurementDate}
            >
              {checking
                ? "Checking sources…"
                : satelliteCheck
                  ? "Check again"
                  : "Check satellite data"}
            </button>
          </div>

          <div role="status" aria-live="polite">
            {checkError && (
              <div className={styles.errorBanner}>
                Satellite check failed: {checkError}
              </div>
            )}
            {satelliteCheckedAt && (
              <p className={styles.hint}>
                Last checked {satelliteCheckedAt.slice(0, 16).replace("T", " ")}{" "}
                UTC
              </p>
            )}
          </div>

          {sat.verdict === "not_checked" && (
            <div className={styles.notice}>
              The satellite follow-up has not been checked yet. Ground evidence
              remains the primary result.
            </div>
          )}
          {sat.verdict === "detected_after_repair" && (
            <div className={`${styles.notice} ${styles.errorNotice}`}>
              {sat.afterRepair.length} plume detection
              {sat.afterRepair.length === 1 ? "" : "s"} recorded after the
              repair. Re-inspect; a detection may be from nearby equipment.
            </div>
          )}
          {sat.verdict === "no_detection_after_repair" && (
            <div className={styles.notice}>
              No plume was detected after the repair. Satellite absence does not
              prove the leak stopped.
            </div>
          )}
          {sat.verdict === "no_data" && (
            <div className={styles.notice}>
              No usable satellite follow-up data is available. Rely on the
              ground evidence and uncertainty.
            </div>
          )}

          {sat.afterRepair.length > 0 && (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Source</th>
                    <th>Distance</th>
                    <th>Emission rate</th>
                    <th>Record</th>
                  </tr>
                </thead>
                <tbody>
                  {sat.afterRepair.map((observation) => (
                    <tr key={observation.id}>
                      <td>{fmtDate(observation.observationDate)}</td>
                      <td>{observation.sourceLabel}</td>
                      <td>{fmtNum(observation.distanceKm, 2)} km</td>
                      <td>
                        {observation.emissionRateKgHr === null
                          ? "Not quantified"
                          : `${fmtNum(observation.emissionRateKgHr, 0)} kg/hr`}
                      </td>
                      <td>
                        <a
                          href={observation.sourceRecordUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Open source
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {sat.sourceStatuses.length > 0 && (
            <div className={styles.sourceStatusGrid}>
              {sat.sourceStatuses.map((source) => (
                <div key={source.title}>
                  <strong>{source.title}</strong>
                  <span>{source.status}</span>
                  <small>{source.reason}</small>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card} aria-labelledby="signoff-heading">
          <div className={styles.cardHeader}>
            <span className={styles.stepNumber}>4</span>
            <div>
              <h2 id="signoff-heading">Reviewer sign-off</h2>
              <p>Record the decision and supporting rationale</p>
            </div>
          </div>
          <form
            className={styles.form}
            onSubmit={(event) => event.preventDefault()}
          >
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Reviewer</span>
                <input
                  type="text"
                  autoComplete="name"
                  value={signOff.reviewer}
                  onChange={(event) =>
                    updateSignOff({ reviewer: event.target.value })
                  }
                  required
                />
              </label>
              <label className={styles.field}>
                <span>Review date</span>
                <input
                  type="date"
                  value={signOff.reviewDate}
                  onChange={(event) =>
                    updateSignOff({ reviewDate: event.target.value })
                  }
                  required
                />
              </label>
              <label className={styles.field}>
                <span>Next check date</span>
                <input
                  type="date"
                  value={signOff.nextCheckDate}
                  onChange={(event) =>
                    updateSignOff({ nextCheckDate: event.target.value })
                  }
                />
              </label>
            </div>

            <fieldset className={styles.decisionFieldset}>
              <legend>Decision</legend>
              <div className={styles.radioGrid}>
                {DECISIONS.map(([value, label]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="validationDecision"
                      checked={signOff.decision === value}
                      onChange={() => updateSignOff({ decision: value })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {closingUnverified && (
              <div className={styles.warningBanner} role="alert">
                This result is {OutcomeLabels[overall.outcome]}. Add a rationale
                before closing the record.
              </div>
            )}

            <label className={styles.field}>
              <span>Notes</span>
              <textarea
                rows={4}
                value={signOff.notes}
                onChange={(event) =>
                  updateSignOff({ notes: event.target.value })
                }
                placeholder="Record evidence, caveats or the next follow-up."
              />
            </label>
          </form>
        </section>

        {saved && (
          <div className={styles.savedBanner} role="status">
            Validation saved and report downloaded.
          </div>
        )}

        <footer className={styles.footerActions}>
          <Link href="/repair" className={styles.secondaryLink}>
            Back to Repair
          </Link>
          <div className={styles.exportActions}>
            {!canExport && (
              <span className={styles.hint}>
                Enter reviewer, review date and a decision.
              </span>
            )}
            <button
              type="button"
              className={styles.primaryButton}
              disabled={!canExport}
              onClick={saveAndExport}
            >
              Save and Download Report
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default ValidationDashboardV2;
