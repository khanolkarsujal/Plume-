export type LifecycleStage =
  | 'Indication'
  | 'Confirmation'
  | 'Repair'
  | 'Validation';

export type StageNavStatus = 'completed' | 'current' | 'blocked';

export type SourceStatus =
  | 'detected'
  | 'no_detection'
  | 'no_usable_data'
  | 'source_failure';

export type ConfirmationOutcome =
  | 'Confirmed active leak'
  | 'Not active at the time of the visit'
  | 'False positive'
  | 'Unable to determine';

export type ValidationVerdict =
  | 'Verified'
  | 'Partly verified'
  | 'Not verified'
  | 'Needs data';

export interface SatelliteEvidenceRecord {
  source: 'Carbon Mapper' | 'NASA EMIT' | 'UNEP MARS';
  status: SourceStatus;
  acquisitionTimestampUtc: string | null;
  fetchTimestampUtc: string;
  longitude: number | null;
  latitude: number | null;
  emissionRateKgHr: number | null;
  uncertaintyKgHr: number | null;
  windSpeedMs: number | null;
  reason: string | null;
}

export interface IndicationRecord {
  plumeId: string;
  sourceAttribution: string;
  fetchTimestampUtc: string;
  observationTimestampUtc: string | null;
  longitude: number;
  latitude: number;
  emissionRateKgHr: number | null;
  uncertaintyKgHr: number | null;
  windSpeedMs: number | null;
  satelliteEvidence: SatelliteEvidenceRecord[];
  isSimulated: boolean;
}

export interface ConfirmationRecord {
  inspectionDateUtc: string;
  technician: string;
  inspectionMethod: string;
  outcome: ConfirmationOutcome;
  notes: string | null;
  savedAtUtc: string;
  isSimulated: boolean;
}

export interface RepairRecord {
  equipment: string;
  defect: string;
  inspectionDateUtc: string;
  technician: string;
  actionTaken: 'repaired' | 'deferred';
  deferralReason: string | null;
  safetyAcknowledged: boolean;
  maintenanceReviewedBy: string | null;
  postRepairMethod: string | null;
  postRepairDateUtc: string | null;
  postRepairValue: number | null;
  postRepairUnit: string | null;
  postRepairEvidenceStatus: 'recorded' | 'missing';
  savedAtUtc: string;
  isSimulated: boolean;
}

export interface ValidationRecord {
  verdict: ValidationVerdict;
  evidenceReasons: string[];
  satelliteFollowUp: SatelliteEvidenceRecord[];
  reviewerName: string | null;
  reviewDateUtc: string | null;
  reviewDecision: 'close' | 'monitor' | 're_inspect' | null;
  reviewRationale: string | null;
  savedAtUtc: string;
}

export interface LifecycleRecord {
  id: string;
  currentStage: LifecycleStage;
  indication: IndicationRecord | null;
  confirmation: ConfirmationRecord | null;
  repair: RepairRecord | null;
  validation: ValidationRecord | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}
