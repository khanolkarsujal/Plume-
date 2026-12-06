"use client";

import classNames from "classnames";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { SourceDataTypes } from "@/types/api/source.types";
import type {
  InvestigationRunResponse,
  InvestigationTransferPayload,
  SelectedPlumeContext,
  SourceInvestigationResult,
  SourceInvestigationStatus,
  SourceKey,
} from "@/types/investigation.types";
import { useInvestigationStore } from "@/store/useInvestigationStore/useInvestigationStore";
import { INSTRUMENT_DETAILS_MAP } from "@/utils/globals";
import { httpGet } from "@/utils/httpClient";
import type {
  ConfirmationOutcome,
  IndicationRecord,
  SatelliteEvidenceRecord,
} from "@/lifecycle";
import { useLifecycleStore } from "@/store/useLifecycleStore/useLifecycleStore";
import { InvestigationRunSchema } from "@/types/apiSchemas";
import styles from "./ConfirmationDashboard.module.scss";

const ComparisonMap = dynamic(
  () => import("@/components/organisms/ComparisonMap/ComparisonMap"),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: 440,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px solid #e2e8f0",
          borderRadius: 6,
          background: "#f1f5f9",
          color: "#475569",
          fontSize: 13,
        }}
      >
        Loading comparison map...
      </div>
    ),
  },
);

function formatUtc(iso: string | null | undefined): string {
  if (!iso) return "Not available";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

function getStatusClass(status: SourceInvestigationStatus): string {
  switch (status) {
    case "Match found":
      return styles.statusMatch;
    case "No matching observation":
      return styles.statusNoMatch;
    case "No observation available":
    case "Data unavailable":
      return styles.statusUnavailable;
    case "Search failed":
      return styles.statusFailed;
  }
}

export const ConfirmationDashboard = () => {
  const router = useRouter();
  const selectedPlume = useInvestigationStore((state) => state.selectedPlume);
  const searchRadiusKm = useInvestigationStore((state) => state.searchRadiusKm);
  const investigationResult = useInvestigationStore(
    (state) => state.investigationResult,
  );
  const setSelectedPlume = useInvestigationStore(
    (state) => state.setSelectedPlume,
  );
  const setSearchRadiusKm = useInvestigationStore(
    (state) => state.setSearchRadiusKm,
  );
  const setInvestigationResult = useInvestigationStore(
    (state) => state.setInvestigationResult,
  );
  const setRepairPayload = useInvestigationStore(
    (state) => state.setRepairPayload,
  );
  const lifecycleRecord = useLifecycleStore((state) => state.record);
  const startIndication = useLifecycleStore((state) => state.startIndication);
  const saveConfirmation = useLifecycleStore((state) => state.saveConfirmation);
  const syncLifecycleToServer = useLifecycleStore(
    (state) => state.syncToServer,
  );

  const [hydratingFromUrl, setHydratingFromUrl] = useState(false);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [selectedDecision, setSelectedDecision] = useState<
    "send_team" | "remote_check" | "no_action"
  >("send_team");
  const [confirmationOutcome, setConfirmationOutcome] =
    useState<ConfirmationOutcome>("Unable to determine");
  const [highlightedObsId, setHighlightedObsId] = useState<string | null>(null);

  useEffect(() => {
    if (!router.isReady) return;
    const sourceParam =
      typeof router.query.source === "string" ? router.query.source : null;
    const plumeParam =
      typeof router.query.plume === "string" ? router.query.plume : null;

    if (!sourceParam) return;
    if (
      selectedPlume &&
      selectedPlume.sourceName === sourceParam &&
      (!plumeParam || selectedPlume.plumeId === plumeParam)
    ) {
      return;
    }

    let cancelled = false;
    setHydratingFromUrl(true);
    setHydrationError(null);

    (async () => {
      try {
        const safeSourcePath = sourceParam.includes("?")
          ? `${encodeURIComponent(sourceParam.slice(0, sourceParam.indexOf("?")))}?${sourceParam.slice(
              sourceParam.indexOf("?") + 1,
            )}`
          : encodeURIComponent(sourceParam);
        const data = (await httpGet({
          url: `/catalog/source/${safeSourcePath}`,
        })) as SourceDataTypes.Data;
        if (cancelled) return;

        const plumes = Array.isArray(data?.plumes) ? data.plumes : [];
        const target =
          (plumeParam
            ? plumes.find((p) => p.plume_id === plumeParam)
            : undefined) ??
          [...plumes].sort((a, b) =>
            a.scene_timestamp > b.scene_timestamp ? -1 : 1,
          )[0];

        if (!target) {
          setHydrationError(
            "Could not locate the specified plume record in Carbon Mapper.",
          );
          return;
        }

        const coords =
          target.geometry_json?.coordinates ?? data.point?.coordinates;
        const instMeta = INSTRUMENT_DETAILS_MAP[target.instrument];
        const runtimePlume = target as SourceDataTypes.Plume & {
          plume_quality?: string | null;
          sensitivity_mode?: string | null;
          gsd?: number | null;
        };

        const hydrated: SelectedPlumeContext = {
          plumeId: target.plume_id,
          plumeUuid: target.id,
          sourceName: sourceParam,
          latitude: coords[1],
          longitude: coords[0],
          timestamp: target.scene_timestamp,
          emissionRateKgHr:
            typeof target.emission_auto === "number"
              ? target.emission_auto
              : (data.source?.emission_auto ?? null),
          emissionUncertaintyKgHr:
            typeof target.emission_uncertainty_auto === "number"
              ? target.emission_uncertainty_auto
              : (data.source?.emission_uncertainty_auto ?? null),
          instrumentCode: target.instrument,
          instrumentLabel: instMeta?.label || target.instrument,
          platform: target.platform || instMeta?.platform || null,
          detectionQuality: runtimePlume.plume_quality ?? null,
          sensitivityMode: runtimePlume.sensitivity_mode ?? null,
          plumeStatus: target.status ?? null,
          gsdMeters:
            typeof runtimePlume.gsd === "number" ? runtimePlume.gsd : null,
          windSpeedMs:
            typeof target.wind_speed_avg_auto === "number"
              ? target.wind_speed_avg_auto
              : null,
          sector: target.sector || data.source?.sector || "1B2",
          gas: target.gas || data.source?.gas || "CH4",
          locationLabel: "Not provided",
          plumePng: target.plume_png ?? null,
          plumeBounds: target.plume_bounds ?? null,
          originalSourceLabel: "Carbon Mapper Open Data Catalog",
          originalSourceUrl: `https://api.carbonmapper.org/api/v1/catalog/plume/${encodeURIComponent(
            target.plume_id,
          )}`,
        };
        setSelectedPlume(hydrated);
      } catch (err) {
        if (!cancelled) {
          setHydrationError(
            err instanceof Error
              ? err.message
              : "Failed to load plume details from URL.",
          );
        }
      } finally {
        if (!cancelled) setHydratingFromUrl(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    router.isReady,
    router.query.source,
    router.query.plume,
    selectedPlume,
    setSelectedPlume,
  ]);

  const executeInvestigation = useCallback(
    async (plume: SelectedPlumeContext, radiusKm: number) => {
      setIsRunning(true);
      setRunError(null);
      try {
        const res = await fetch("/api/investigate/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            lat: plume.latitude,
            lon: plume.longitude,
            radiusKm,
            timestamp: plume.timestamp,
            plumeId: plume.plumeId,
            sourceName: plume.sourceName,
            instrumentCode: plume.instrumentCode,
          }),
        });
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(
            errBody.error ||
              `Investigation endpoint returned HTTP ${res.status}`,
          );
        }
        const parsed = InvestigationRunSchema.safeParse(await res.json());
        if (!parsed.success) {
          throw new Error(
            "The investigation response was incomplete or invalid.",
          );
        }
        const payload = parsed.data as unknown as InvestigationRunResponse;
        setInvestigationResult(payload);
      } catch (err) {
        setRunError(
          err instanceof Error
            ? err.message
            : "Failed to execute investigation.",
        );
      } finally {
        setIsRunning(false);
      }
    },
    [setInvestigationResult],
  );

  useEffect(() => {
    if (!selectedPlume) return;
    const alreadyLoadedForPlume =
      investigationResult &&
      investigationResult.selectedPlume.plumeId === selectedPlume.plumeId &&
      investigationResult.searchRadiusKm === searchRadiusKm;

    if (!alreadyLoadedForPlume && !isRunning) {
      executeInvestigation(selectedPlume, searchRadiusKm);
    }
  }, [
    selectedPlume,
    searchRadiusKm,
    investigationResult,
    isRunning,
    executeInvestigation,
  ]);

  const sourceList: SourceInvestigationResult[] = useMemo(() => {
    if (!investigationResult) return [];
    return [
      investigationResult.sources.nasaEmit,
      investigationResult.sources.unepMars,
      investigationResult.sources.cmHistorical,
    ];
  }, [investigationResult]);

  const allMatches = useMemo(() => {
    if (!investigationResult) return [];
    return [
      ...investigationResult.sources.nasaEmit.matches,
      ...investigationResult.sources.unepMars.matches,
      ...investigationResult.sources.cmHistorical.matches,
    ];
  }, [investigationResult]);

  const handleContinueToRepair = () => {
    if (!selectedPlume || !investigationResult) return;

    const now = new Date().toISOString();
    const satelliteEvidence: SatelliteEvidenceRecord[] = [
      {
        source: "Carbon Mapper",
        status: "detected",
        acquisitionTimestampUtc: selectedPlume.timestamp,
        fetchTimestampUtc: now,
        longitude: selectedPlume.longitude,
        latitude: selectedPlume.latitude,
        emissionRateKgHr: selectedPlume.emissionRateKgHr,
        uncertaintyKgHr: selectedPlume.emissionUncertaintyKgHr,
        windSpeedMs: selectedPlume.windSpeedMs ?? null,
        reason: "Selected public plume indication.",
      },
    ];

    const indication: IndicationRecord = {
      plumeId: selectedPlume.plumeId,
      sourceAttribution: selectedPlume.originalSourceLabel,
      fetchTimestampUtc: now,
      observationTimestampUtc: selectedPlume.timestamp,
      longitude: selectedPlume.longitude,
      latitude: selectedPlume.latitude,
      emissionRateKgHr: selectedPlume.emissionRateKgHr,
      uncertaintyKgHr: selectedPlume.emissionUncertaintyKgHr,
      windSpeedMs: selectedPlume.windSpeedMs ?? null,
      satelliteEvidence,
      isSimulated: false,
    };

    if (!lifecycleRecord || lifecycleRecord.id !== selectedPlume.plumeId) {
      startIndication(indication);
    }

    saveConfirmation({
      inspectionDateUtc: now,
      technician: "Field team",
      inspectionMethod:
        selectedDecision === "send_team"
          ? "Field inspection planned"
          : selectedDecision === "remote_check"
            ? "Remote check"
            : "No immediate field action",
      outcome: confirmationOutcome,
      notes: `Selected next action: ${selectedDecision}. ${investigationResult.conclusion.groundInspectionDisclaimer}`,
      savedAtUtc: now,
      isSimulated: true,
    });

    void syncLifecycleToServer();

    const transferPayload: InvestigationTransferPayload = {
      selectedPlume,
      searchRadiusKm: investigationResult.searchRadiusKm,
      investigatedAt: investigationResult.investigatedAt,
      sources: investigationResult.sources,
      allMatches,
      conclusion: investigationResult.conclusion,
      sourceReferences: investigationResult.sourceReferences,
      dataAvailabilityAndLimitations:
        investigationResult.dataAvailabilityAndLimitations,
    };
    setRepairPayload(transferPayload);

    if (confirmationOutcome === "Confirmed active leak") {
      router.push("/repair");
    } else {
      router.push("/");
    }
  };

  if (hydratingFromUrl) {
    return (
      <div className={styles.scrollHost}>
        <div className={styles.container}>
          <div className={styles.loadingBanner}>
            Loading selected Carbon Mapper plume details for confirmation
            investigation...
          </div>
        </div>
      </div>
    );
  }

  if (!selectedPlume) {
    return (
      <div className={styles.scrollHost}>
        <div className={styles.emptyState}>
          <div className={styles.eyebrow}>Confirmation · Stage 2</div>
          <h2>No methane plume selected for investigation</h2>
          <p>
            {hydrationError
              ? hydrationError
              : 'Select a detected methane plume on the Indication map and click "Investigate Plume" to automatically transfer its coordinates and metadata into this confirmation console.'}
          </p>
          <div>
            <Link
              href="/"
              className={styles.btnPrimary}
              style={{ display: "inline-block", textDecoration: "none" }}
            >
              Go to Indication Map
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.scrollHost}>
      <div className={styles.container}>
        {/* PAGE HEADER */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
          }}
        >
          <div>
            <div className={styles.eyebrow} style={{ letterSpacing: "0.08em" }}>
              CONFIRMATION
            </div>
            <div
              className={styles.subText}
              style={{
                textTransform: "uppercase",
                fontSize: 11,
                fontWeight: 700,
                color: "#64748b",
                marginTop: 2,
              }}
            >
              Methane Investigation
            </div>
            <h1
              style={{
                margin: "4px 0 2px",
                fontSize: 24,
                fontWeight: 700,
                color: "#0f172a",
              }}
            >
              Plume investigation
            </h1>
            <div style={{ fontSize: 13, color: "#475569" }}>
              {selectedPlume.locationLabel}
            </div>
          </div>
          <span
            className={classNames(styles.statusTag, styles.statusMatch)}
            style={{ fontSize: 12, padding: "4px 10px" }}
          >
            Stage 2
          </span>
        </div>

        {/* SECTION 01 — SELECTED PLUME */}
        <section
          className={styles.section}
          aria-labelledby="selected-plume-heading"
        >
          <div
            className={styles.sectionHeader}
            style={{ borderBottom: "none", paddingBottom: 0 }}
          >
            <h2
              id="selected-plume-heading"
              className={styles.sectionTitle}
              style={{ fontSize: 15, fontWeight: 700 }}
            >
              01 — Selected plume
            </h2>
          </div>

          {selectedPlume.plumePng && (
            <div
              style={{
                width: "100%",
                height: 380,
                borderRadius: 6,
                overflow: "hidden",
                background: "#0f172a",
                position: "relative",
              }}
            >
              <img
                src={selectedPlume.plumePng}
                alt={`Plume ${selectedPlume.plumeId}`}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginTop: 4,
            }}
          >
            <span
              className={classNames(styles.mono, styles.sectionTitle)}
              style={{ fontSize: 15 }}
            >
              {selectedPlume.plumeId}
            </span>
            <span
              className={classNames(styles.statusTag, styles.statusUnavailable)}
              style={{
                background: "#ffedd5",
                color: "#c2410c",
                borderColor: "#fdba74",
              }}
            >
              Under investigation
            </span>
          </div>

          <div className={styles.summaryGrid}>
            <div className={styles.summaryCell}>
              <span className={styles.metricLabel}>Emission estimate</span>
              <span className={classNames(styles.metricValue, styles.mono)}>
                {selectedPlume.emissionRateKgHr !== null
                  ? `${Math.round(selectedPlume.emissionRateKgHr).toLocaleString()} kg/hr`
                  : "Not quantified"}
              </span>
            </div>

            <div className={styles.summaryCell}>
              <span className={styles.metricLabel}>Detection date</span>
              <span className={classNames(styles.metricValue, styles.mono)}>
                {formatUtc(selectedPlume.timestamp)}
              </span>
            </div>

            <div className={styles.summaryCell}>
              <span className={styles.metricLabel}>Latitude</span>
              <span className={classNames(styles.metricValue, styles.mono)}>
                {selectedPlume.latitude.toFixed(5)}°
              </span>
            </div>

            <div className={styles.summaryCell}>
              <span className={styles.metricLabel}>Longitude</span>
              <span className={classNames(styles.metricValue, styles.mono)}>
                {selectedPlume.longitude.toFixed(5)}°
              </span>
            </div>
          </div>
        </section>

        {isRunning && !investigationResult && (
          <div className={styles.loadingBanner}>
            <span>
              Querying NASA EMIT v2, UNEP MARS archive, and Carbon Mapper
              historical catalog...
            </span>
          </div>
        )}

        {runError && (
          <div className={styles.errorBanner} role="alert">
            <span>Investigation failed: {runError}</span>
            <button
              type="button"
              className={styles.btnSecondary}
              onClick={() =>
                executeInvestigation(selectedPlume, searchRadiusKm)
              }
            >
              Retry
            </button>
          </div>
        )}

        {investigationResult && (
          <>
            {/* SECTION 02 — SUPPORTING SATELLITE EVIDENCE */}
            <section
              className={styles.section}
              aria-labelledby="source-status-heading"
            >
              <div
                className={styles.sectionHeader}
                style={{ borderBottom: "none", paddingBottom: 0 }}
              >
                <div>
                  <h2
                    id="source-status-heading"
                    className={styles.sectionTitle}
                    style={{ fontSize: 15, fontWeight: 700 }}
                  >
                    02 — Supporting satellite evidence
                  </h2>
                  <p className={styles.subText}>
                    Observations found near the selected plume.
                  </p>
                </div>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                {sourceList.map((src) => (
                  <div
                    key={src.sourceKey}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 16px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 6,
                      background: "#ffffff",
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: 14,
                          color: "#0f172a",
                        }}
                      >
                        {src.title}
                      </div>
                      <div
                        style={{ fontSize: 12, color: "#475569", marginTop: 2 }}
                      >
                        {src.statusReason}
                      </div>
                    </div>
                    <span
                      className={classNames(
                        styles.statusTag,
                        getStatusClass(src.status),
                      )}
                    >
                      {src.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 03 — OBSERVATION COMPARISON MAP */}
            <section
              className={styles.section}
              aria-labelledby="comparison-map-heading"
            >
              <div
                className={styles.sectionHeader}
                style={{ borderBottom: "none", paddingBottom: 0 }}
              >
                <div>
                  <h2
                    id="comparison-map-heading"
                    className={styles.sectionTitle}
                    style={{ fontSize: 15, fontWeight: 700 }}
                  >
                    03 — Observation comparison map
                  </h2>
                </div>
              </div>

              <ComparisonMap
                selectedPlume={selectedPlume}
                searchRadiusKm={investigationResult.searchRadiusKm}
                emitMatches={investigationResult.sources.nasaEmit.matches}
                marsMatches={investigationResult.sources.unepMars.matches}
                cmHistoricalMatches={
                  investigationResult.sources.cmHistorical.matches
                }
                highlightedId={highlightedObsId}
                onSelectObservation={(obs) =>
                  setHighlightedObsId(obs ? obs.id : null)
                }
              />
            </section>

            {/* SECTION 04 — INVESTIGATION CONCLUSION */}
            <section
              className={styles.section}
              aria-labelledby="conclusion-heading"
            >
              <div
                className={styles.sectionHeader}
                style={{ borderBottom: "none", paddingBottom: 0 }}
              >
                <div>
                  <h2
                    id="conclusion-heading"
                    className={styles.sectionTitle}
                    style={{ fontSize: 15, fontWeight: 700 }}
                  >
                    04 — Investigation conclusion
                  </h2>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  className={classNames(styles.statusTag, styles.statusMatch)}
                >
                  Supporting evidence found
                </span>
              </div>

              <p
                className={styles.sourceReason}
                style={{ fontSize: 14, color: "#0f172a" }}
              >
                {investigationResult.conclusion.explanation}
              </p>
            </section>

            {/* SECTION 05 — INSPECTION DECISION */}
            <section
              className={styles.section}
              aria-labelledby="decision-heading"
            >
              <div
                className={styles.sectionHeader}
                style={{ borderBottom: "none", paddingBottom: 0 }}
              >
                <div>
                  <h2
                    id="decision-heading"
                    className={styles.sectionTitle}
                    style={{ fontSize: 15, fontWeight: 700 }}
                  >
                    05 — Inspection decision
                  </h2>
                  <p className={styles.subText}>Choose the next action.</p>
                </div>
              </div>

              <div
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "14px 16px",
                    border: `2px solid ${selectedDecision === "send_team" ? "#1d4ed8" : "#e2e8f0"}`,
                    borderRadius: 6,
                    background:
                      selectedDecision === "send_team" ? "#f8fafc" : "#ffffff",
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedDecision("send_team")}
                >
                  <input
                    type="radio"
                    name="inspectionDecision"
                    checked={selectedDecision === "send_team"}
                    onChange={() => setSelectedDecision("send_team")}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: "#0f172a",
                      }}
                    >
                      Send inspection team
                    </div>
                    <div
                      style={{ fontSize: 12, color: "#475569", marginTop: 2 }}
                    >
                      Recommended: investigate the location on site.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "14px 16px",
                    border: `2px solid ${selectedDecision === "remote_check" ? "#1d4ed8" : "#e2e8f0"}`,
                    borderRadius: 6,
                    background:
                      selectedDecision === "remote_check"
                        ? "#f8fafc"
                        : "#ffffff",
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedDecision("remote_check")}
                >
                  <input
                    type="radio"
                    name="inspectionDecision"
                    checked={selectedDecision === "remote_check"}
                    onChange={() => setSelectedDecision("remote_check")}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: "#0f172a",
                      }}
                    >
                      Remote check only
                    </div>
                    <div
                      style={{ fontSize: 12, color: "#475569", marginTop: 2 }}
                    >
                      Verify via operator telemetry without dispatching field
                      staff.
                    </div>
                  </div>
                </label>

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: "14px 16px",
                    border: `2px solid ${selectedDecision === "no_action" ? "#1d4ed8" : "#e2e8f0"}`,
                    borderRadius: 6,
                    background:
                      selectedDecision === "no_action" ? "#f8fafc" : "#ffffff",
                    cursor: "pointer",
                  }}
                  onClick={() => setSelectedDecision("no_action")}
                >
                  <input
                    type="radio"
                    name="inspectionDecision"
                    checked={selectedDecision === "no_action"}
                    onChange={() => setSelectedDecision("no_action")}
                    style={{ marginTop: 3 }}
                  />
                  <div>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: 14,
                        color: "#0f172a",
                      }}
                    >
                      No immediate action
                    </div>
                    <div
                      style={{ fontSize: 12, color: "#475569", marginTop: 2 }}
                    >
                      Archive event as false positive or non-actionable anomaly.
                    </div>
                  </div>
                </label>
              </div>

              <fieldset
                style={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 6,
                  padding: 14,
                  margin: 0,
                }}
              >
                <legend
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: "#334155",
                    padding: "0 6px",
                  }}
                >
                  Field confirmation result
                </legend>
                {(
                  [
                    "Confirmed active leak",
                    "Not active at the time of the visit",
                    "False positive",
                    "Unable to determine",
                  ] as ConfirmationOutcome[]
                ).map((outcome) => (
                  <label
                    key={outcome}
                    style={{
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      minHeight: 36,
                    }}
                  >
                    <input
                      type="radio"
                      name="confirmationOutcome"
                      checked={confirmationOutcome === outcome}
                      onChange={() => setConfirmationOutcome(outcome)}
                    />
                    <span style={{ fontSize: 13 }}>{outcome}</span>
                  </label>
                ))}
              </fieldset>

              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  style={{
                    width: "100%",
                    padding: "12px",
                    fontSize: 14,
                    textAlign: "center",
                  }}
                  onClick={handleContinueToRepair}
                  disabled={isRunning}
                >
                  Save confirmation and continue
                </button>
              </div>

              <p
                style={{
                  margin: "4px 0 0",
                  fontSize: 11,
                  color: "#64748b",
                  lineHeight: 1.45,
                }}
              >
                {investigationResult.conclusion.groundInspectionDisclaimer}
              </p>
            </section>
          </>
        )}
      </div>
    </div>
  );
};

export default ConfirmationDashboard;
