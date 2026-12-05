import type { Geometry } from 'geojson';

export interface SelectedPlumeContext {
    plumeId: string;
    plumeUuid?: string;
    sourceName: string;
    latitude: number;
    longitude: number;
    timestamp: string;
    emissionRateKgHr: number | null;
    emissionUncertaintyKgHr: number | null;
    instrumentCode: string;
    instrumentLabel: string;
    platform?: string | null;
    detectionQuality: string | null;
    sensitivityMode?: string | null;
    plumeStatus?: string | null;
    gsdMeters?: number | null;
    windSpeedMs?: number | null;
    sector: string;
    gas: string;
    locationLabel: string;
    plumePng?: string | null;
    plumeBounds?: [number, number, number, number] | null;
    originalSourceLabel: string;
    originalSourceUrl: string;
}

export type SourceInvestigationStatus =
    | 'Match found'
    | 'No matching observation'
    | 'No observation available'
    | 'Data unavailable'
    | 'Search failed';

export type SourceKey = 'nasa_emit' | 'unep_mars' | 'cm_historical';

export interface MarsResponseStatus {
    actionable: string | null;
    notified: string | null;
    sourceNotified: string | null;
    feedback: string | null;
    feedbackOperator: string | null;
    feedbackGovernment: string | null;
    persistencyCategory: string | null;
    persistency: number | null;
    sourceType: string | null;
    marsSourceName: string | null;
}

export interface EnhancementStats {
    min: number | null;
    max: number | null;
    mean: number | null;
    validPercent: number | null;
    unit: string;
}

export interface EvidenceObservation {
    id: string;
    sourceKey: SourceKey;
    sourceLabel: string;
    observationDate: string;
    latitude: number;
    longitude: number;
    distanceKm: number;
    overlapsGeometry?: boolean;
    instrument: string;
    platform?: string | null;
    emissionRateKgHr: number | null;
    emissionUncertaintyKgHr: number | null;
    enhancementStats?: EnhancementStats | null;
    responseStatus?: MarsResponseStatus | null;
    detectionQuality?: string | null;
    geometry?: Geometry | null;
    bbox?: [number, number, number, number] | null;
    previewImageUrl?: string | null;
    sourceRecordUrl: string;
    sceneOrTileId?: string | null;
    deduplicatedAgainstSource1?: boolean;
    deduplicationReason?: string | null;
    temporalRelation?: 'same_day' | 'within_30_days' | 'historical_prior' | 'subsequent' | null;
    timeDeltaDays?: number | null;
}

export interface SourceInvestigationResult {
    sourceKey: SourceKey;
    title: string;
    status: SourceInvestigationStatus;
    statusReason: string;
    summaryObservationDate: string | null;
    summaryDistanceKm: number | null;
    officialSourceUrl: string;
    officialDocsUrl?: string;
    limitationsNote: string;
    coverageMetadata: Record<string, string | number | boolean | null>;
    matches: EvidenceObservation[];
}

export type ConclusionOutcome =
    | 'Multiple observations support the detection.'
    | 'One additional observation supports the detection.'
    | 'Historical observations indicate recurring emissions.'
    | 'No matching observation found.'
    | 'Insufficient data for comparison.';

export interface InvestigationConclusion {
    outcome: ConclusionOutcome;
    explanation: string;
    supportingObservationIds: string[];
    independentExternalCount: number;
    independentHistoricalCount: number;
    deduplicatedCount: number;
    groundInspectionDisclaimer: string;
}

export interface InvestigationRunResponse {
    selectedPlume: {
        plumeId: string;
        sourceName: string;
        latitude: number;
        longitude: number;
        timestamp: string;
        instrumentCode: string;
    };
    searchRadiusKm: number;
    investigatedAt: string;
    sources: {
        nasaEmit: SourceInvestigationResult;
        unepMars: SourceInvestigationResult;
        cmHistorical: SourceInvestigationResult;
    };
    conclusion: InvestigationConclusion;
    sourceReferences: { label: string; url: string }[];
    dataAvailabilityAndLimitations: string[];
}

export interface InvestigationTransferPayload {
    selectedPlume: SelectedPlumeContext;
    searchRadiusKm: number;
    investigatedAt: string;
    sources: {
        nasaEmit: SourceInvestigationResult;
        unepMars: SourceInvestigationResult;
        cmHistorical: SourceInvestigationResult;
    };
    allMatches: EvidenceObservation[];
    conclusion: InvestigationConclusion;
    sourceReferences: { label: string; url: string }[];
    dataAvailabilityAndLimitations: string[];
}
