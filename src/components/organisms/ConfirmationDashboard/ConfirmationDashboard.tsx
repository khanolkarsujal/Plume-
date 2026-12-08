"use client";

import classNames from "classnames";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

    if (
      !lifecycleRecord ||
      lifecycleRecord.id !== selectedPlume.plumeId ||
      !lifecycleRecord.indication
    ) {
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
    try {
      setRepairPayload(transferPayload);
    } catch {
      // Ignore sessionStorage quota errors so lifecycle navigation is never blocked.
    }

    if (confirmationOutcome === "Confirmed active leak") {
      void router.push("/repair");
    } else {
      void router.push("/");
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

        {/* UNIFIED WORKSTATION — 01 SELECTED PLUME + 02 SUPPORTING SATELLITE EVIDENCE */}
        {(() => {
          const matchedSourcesCount = sourceList.filter(
            (s) => s.status === "Match found",
          ).length;
          const primarySource =
            sourceList.find((s) => s.status === "Match found") ??
            sourceList[0] ??
            null;
          const primaryMatch =
            allMatches.find((m) => Boolean(m.previewImageUrl)) ??
            allMatches[0] ??
            null;
          const additionalSources = primarySource
            ? sourceList.filter((s) => s.sourceKey !== primarySource.sourceKey)
            : [
                {
                  sourceKey: "nasa_emit" as const,
                  title: "NASA EMIT",
                  status: null,
                  statusReason: "Querying archive",
                },
                {
                  sourceKey: "unep_mars" as const,
                  title: "UNEP MARS",
                  status: null,
                  statusReason: "Querying archive",
                },
                {
                  sourceKey: "cm_historical" as const,
                  title: "Carbon Mapper",
                  status: null,
                  statusReason: "Querying archive",
                },
              ];

          const getReadableStatus = (
            status: SourceInvestigationStatus | null,
          ) => {
            if (!status) return isRunning ? "Checking" : "Waiting";
            if (status === "Match found") return "Checked · Confirmed";
            if (status === "No matching observation") return "Checked · No match";
            return "Not sure";
          };

          return (
            <Card
              aria-labelledby="selected-plume-heading"
              className="w-full rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              {/* Top Workstation Header */}
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Investigation / Stage 02
                  </div>
                  <h2
                    id="selected-plume-heading"
                    className="mt-0.5 text-base font-semibold text-slate-900"
                  >
                    Satellite evidence assessment
                  </h2>
                </div>
                <span
                  className={classNames(
                    "inline-flex items-center rounded-md px-2.5 py-1 text-xs font-medium",
                    investigationResult && matchedSourcesCount > 0
                      ? "border border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]"
                      : runError
                        ? "border border-red-200 bg-red-50 text-red-700"
                        : isRunning
                          ? "bg-[#D95F18]/10 text-[#9A3D09]"
                          : "border border-slate-200 bg-slate-100 text-slate-700",
                  )}
                >
                  {investigationResult
                    ? `${matchedSourcesCount} source${matchedSourcesCount === 1 ? "" : "s"} matched`
                    : runError
                      ? "Verification error"
                      : isRunning
                        ? "Checking archives"
                        : "Ready"}
                </span>
              </div>

              {/* 50/50 Unified Two-Panel Grid */}
              <div className="flex w-full flex-col gap-6 md:flex-row md:items-stretch">
                {/* LEFT PANEL: 01 / SELECTED PLUME */}
                <section
                  aria-label="Selected plume"
                  className="flex w-full min-w-0 flex-col md:w-1/2"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      01 / Selected plume
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#D95F18]/10 px-2 py-0.5 text-[11px] font-medium text-[#9A3D09]">
                      Selected
                    </span>
                  </div>

                  <div className="aspect-[5/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                    {selectedPlume.plumePng ? (
                      <img
                        src={selectedPlume.plumePng}
                        alt={`Plume ${selectedPlume.plumeId}`}
                        className="block h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC] text-xs text-slate-500">
                        Satellite plume raster not available
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border-b border-slate-100 pb-3.5">
                    <div className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                      {selectedPlume.emissionRateKgHr !== null
                        ? Math.round(
                            selectedPlume.emissionRateKgHr,
                          ).toLocaleString()
                        : "Not quantified"}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      kg/hr · Estimated emissions
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-1 flex-col justify-between gap-3">
                    <div className="space-y-3">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Plume identifier
                        </div>
                        <div className="mt-0.5 break-all font-mono text-xs font-medium text-slate-900">
                          {selectedPlume.plumeId}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-6">
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Detected
                          </div>
                          <div className="mt-0.5 font-mono text-xs font-medium text-slate-900 tabular-nums">
                            {formatUtc(selectedPlume.timestamp)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Status
                          </div>
                          <div className="mt-0.5 text-xs font-medium text-slate-900">
                            {investigationResult
                              ? "Checked"
                              : runError
                                ? "Error"
                                : "Investigating"}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Lat
                        </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {selectedPlume.latitude.toFixed(5)}°
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                          Lon
                        </span>
                        <span className="font-mono font-medium text-slate-900 tabular-nums">
                          {selectedPlume.longitude.toFixed(5)}°
                        </span>
                      </div>
                    </div>
                  </div>
                </section>

                {/* RIGHT PANEL: 02 / SUPPORTING SATELLITE EVIDENCE */}
                <section
                  aria-labelledby="source-status-heading"
                  className="flex w-full min-w-0 flex-col border-t border-slate-100 pt-6 md:w-1/2 md:border-l md:border-t-0 md:pl-6 md:pt-0"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h2
                      id="source-status-heading"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                    >
                      02 / Supporting satellite evidence
                    </h2>
                    <span
                      className={classNames(
                        "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium",
                        primarySource?.status === "Match found"
                          ? "border border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]"
                          : primarySource?.status === "No matching observation"
                            ? "border border-slate-200 bg-slate-100 text-slate-700"
                            : "bg-[#D95F18]/10 text-[#9A3D09]",
                      )}
                    >
                      {primarySource?.status === "Match found"
                        ? "Matched"
                        : primarySource?.status === "No matching observation"
                          ? "No match"
                          : isRunning && !investigationResult
                            ? "Checking"
                            : "Not sure"}
                    </span>
                  </div>

                  <div className="aspect-[5/3] w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-950">
                    {primaryMatch?.previewImageUrl ? (
                      <img
                        src={primaryMatch.previewImageUrl}
                        alt={`${primaryMatch.sourceLabel} supporting observation`}
                        className="block h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#F8FAFC] px-4 text-center text-xs text-slate-500">
                        {isRunning && !investigationResult
                          ? "Querying independent satellite archives..."
                          : "No independent satellite preview image available"}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 border-b border-slate-100 pb-3.5">
                    <div className="truncate text-2xl font-bold tracking-tight text-slate-900">
                      {primaryMatch?.sourceLabel ??
                        primarySource?.title ??
                        "Satellite archives"}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">
                      {primaryMatch
                        ? "Independent satellite observation"
                        : primarySource?.statusReason ??
                          "Checking NASA EMIT, UNEP MARS, and Carbon Mapper"}
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-1 flex-col justify-between gap-3">
                    <div className="space-y-3">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Dataset
                        </div>
                        <div className="mt-0.5 break-all font-mono text-xs font-medium text-slate-900">
                          {primaryMatch?.sceneOrTileId ??
                            primaryMatch?.instrument ??
                            (isRunning && !investigationResult
                              ? "Querying..."
                              : "Not provided")}
                        </div>
                      </div>

                      <div
                        className={classNames(
                          "rounded-lg border px-3 py-2.5",
                          primarySource?.status === "Match found"
                            ? "border-[#A9CDBD] bg-[#DCEFE6]/75"
                            : "border-slate-200 bg-[#F8FAFC]",
                        )}
                      >
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                          Spatial alignment
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-slate-900">
                          {primarySource?.status === "Match found"
                            ? "Observation matched"
                            : isRunning && !investigationResult
                              ? "Checking spatial alignment"
                              : primarySource?.status ?? "No observation matched"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-600">
                          {primaryMatch
                            ? `${primaryMatch.distanceKm.toFixed(2)} km from selected plume (within ${investigationResult?.searchRadiusKm ?? searchRadiusKm} km radius)`
                            : primarySource?.statusReason ??
                              `Checking within ${searchRadiusKm} km search radius`}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 pt-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Additional sources
                      </div>
                      {additionalSources.map((src) => (
                        <div
                          key={src.sourceKey}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {src.title}
                          </span>
                          <span className="text-slate-500">
                            {getReadableStatus(src.status)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </Card>
          );
        })()}

        {runError && (
          <div className={styles.errorBanner} role="alert">
            <span>Investigation failed: {runError}</span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                executeInvestigation(selectedPlume, searchRadiusKm)
              }
            >
              Retry
            </Button>
          </div>
        )}

        {investigationResult && (
          <>

            {/* SECTION 03 — OBSERVATION COMPARISON MAP */}
            <Card
              aria-labelledby="comparison-map-heading"
              className="w-full rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <h2
                    id="comparison-map-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    03 — Observation comparison map
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Compare satellite observations and historical plume records
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B]"
                >
                  Comparison view
                </Badge>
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

              <div className="mt-4 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
                {(() => {
                  const outcome = investigationResult.conclusion.outcome;
                  const hasSupportingEvidence =
                    outcome !== "No matching observation found." &&
                    outcome !== "Insufficient data for comparison.";
                  const conclusionBadgeLabel =
                    outcome === "No matching observation found."
                      ? "No supporting evidence"
                      : outcome === "Insufficient data for comparison."
                        ? "Insufficient data"
                        : "Supporting evidence found";

                  return (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                            Investigation conclusion
                          </span>
                          <Badge
                            variant="outline"
                            className={classNames(
                              "rounded-md px-2.5 py-0.5 text-[11px] font-medium",
                              hasSupportingEvidence
                                ? "border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]"
                                : "border-slate-200 bg-white text-slate-700",
                            )}
                          >
                            {conclusionBadgeLabel}
                          </Badge>
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">
                          {investigationResult.conclusion.explanation}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                <span className="tabular-nums">
                  4 comparison sources · {1 + allMatches.length} observation
                  {1 + allMatches.length === 1 ? "" : "s"} in view
                </span>
                <span>Radius: {investigationResult.searchRadiusKm} km</span>
              </div>
            </Card>

            {/* SECTION 04 — INSPECTION DECISION */}
            <Card
              aria-labelledby="decision-heading"
              className="w-full rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Investigation / Stage 04
                  </div>
                  <h2
                    id="decision-heading"
                    className="mt-0.5 text-sm font-semibold text-slate-900"
                  >
                    04 — Inspection decision
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Determine the next inspection action and record its outcome.
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="rounded-md border-[#D95F18]/25 bg-[#D95F18]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D95F18]"
                >
                  Awaiting decision
                </Badge>
              </div>

              <div className="flex w-full flex-col gap-6 md:flex-row md:items-stretch">
                {/* LEFT COLUMN — Inspection Action */}
                <div className="flex w-full flex-col md:w-1/2">
                  <div className="mb-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      01 / Inspection action
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Choose the next action.
                    </p>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Inspection action"
                    className="flex flex-1 flex-col gap-2.5"
                  >
                    {(
                      [
                        {
                          value: "send_team",
                          title: "Send inspection team",
                          description: "Investigate the location on site.",
                          recommended: true,
                        },
                        {
                          value: "remote_check",
                          title: "Remote check only",
                          description:
                            "Verify via operator telemetry without dispatching field staff.",
                          recommended: false,
                        },
                        {
                          value: "no_action",
                          title: "No immediate action",
                          description:
                            "Archive event as false positive or non-actionable anomaly.",
                          recommended: false,
                        },
                      ] as const
                    ).map((option) => {
                      const isSelected = selectedDecision === option.value;
                      return (
                        <label
                          key={option.value}
                          onClick={() => setSelectedDecision(option.value)}
                          className={classNames(
                            "relative box-border flex min-h-[68px] flex-1 cursor-pointer flex-col justify-center rounded-lg border border-solid px-4 py-3 transition-colors duration-150",
                            isSelected
                              ? "border-[#D95F18] bg-[#D95F18]/[0.04] ring-1 ring-[#D95F18]/20"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                          )}
                        >
                          <input
                            type="radio"
                            name="inspectionDecision"
                            value={option.value}
                            checked={isSelected}
                            onChange={() => setSelectedDecision(option.value)}
                            className="sr-only"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900">
                              {option.title}
                            </span>
                            {option.recommended && (
                              <span className="shrink-0 rounded-md border border-[#D95F18]/25 bg-[#D95F18]/10 px-2 py-0.5 text-[10px] font-medium text-[#D95F18]">
                                Recommended
                              </span>
                            )}
                          </div>
                          <span className="mt-1 text-[11px] leading-snug text-slate-600">
                            {option.description}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT COLUMN — Field Confirmation (2x2 Grid) */}
                <div className="flex w-full flex-col md:w-1/2">
                  <div className="mb-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      02 / Field confirmation
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Record the physical inspection result.
                    </p>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Field confirmation result"
                    className={styles.fieldConfirmationGrid}
                  >
                    {(
                      [
                        {
                          outcome: "Confirmed active leak" as ConfirmationOutcome,
                          description: "Leak observed on site.",
                        },
                        {
                          outcome:
                            "Not active at the time of the visit" as ConfirmationOutcome,
                          description: "No active emission during visit.",
                        },
                        {
                          outcome: "False positive" as ConfirmationOutcome,
                          description: "No valid leak detected.",
                        },
                        {
                          outcome: "Unable to determine" as ConfirmationOutcome,
                          description: "Insufficient field evidence.",
                        },
                      ] as const
                    ).map(({ outcome, description }) => {
                      const isSelected = confirmationOutcome === outcome;
                      return (
                        <label
                          key={outcome}
                          onClick={() => setConfirmationOutcome(outcome)}
                          className={classNames(
                            "relative box-border flex min-h-[100px] w-full cursor-pointer flex-col justify-center rounded-lg border border-solid px-4 py-3 transition-colors duration-150",
                            isSelected
                              ? "border-[#A9CDBD] bg-[#DCEFE6]/65 ring-1 ring-[#A9CDBD]"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                          )}
                        >
                          <input
                            type="radio"
                            name="confirmationOutcome"
                            value={outcome}
                            checked={isSelected}
                            onChange={() => setConfirmationOutcome(outcome)}
                            className="sr-only"
                          />
                          <span className="text-xs font-semibold leading-snug text-slate-900">
                            {outcome}
                          </span>
                          <span className="mt-1 text-[11px] leading-snug text-slate-600">
                            {description}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  className="h-10 w-full rounded-lg border border-[#A9CDBD] bg-[#DCEFE6] text-xs font-semibold text-[#1E293B] shadow-none transition-colors hover:bg-[#CBE5D9] active:bg-[#BBDACA]"
                  onClick={handleContinueToRepair}
                  disabled={isRunning}
                >
                  Save confirmation and continue
                </Button>

                <p className="text-xs leading-relaxed text-slate-500">
                  {investigationResult.conclusion.groundInspectionDisclaimer}
                </p>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default ConfirmationDashboard;
