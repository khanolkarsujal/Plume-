export type Stage = 'Indication' | 'Confirmation' | 'Repair' | 'Validation';

export type EvidenceLabel =
  | 'Verified fact'
  | 'Expert opinion'
  | 'Reasonable inference'
  | 'Hypothesis'
  | 'Unknown';

export type RecommendationAction =
  | 'Investigate now'
  | 'Re-survey first'
  | 'Deprioritize';

export type ConfirmationOutcome =
  | 'Confirmed active leak'
  | 'Not active at the time of the visit'
  | 'False positive'
  | 'Unable to determine';

export type InspectionMethod =
  | 'Optical gas imaging'
  | 'Handheld detector'
  | 'Other';

export type RepairComplexity = 'Simple' | 'Complex';

export type ValidationResult =
  | 'No emission found after the repair'
  | 'Emission still present'
  | 'Unable to determine';

export interface SourceContext {
  persistenceRatio: number | null;
  positiveDetects: number | null;
  nullDetects: number | null;
}

export interface LifecycleEntry {
  id: string;
  detectionId: string;
  stage: Stage;
  date: string;
  entryType: 'dispatch' | 'confirmation' | 'repair' | 'validation';
  crewSent?: boolean;
  inspectionMethod?: InspectionMethod;
  confirmationOutcome?: ConfirmationOutcome;
  repairDescription?: string;
  repairComplexity?: RepairComplexity;
  validationResult?: ValidationResult;
  notes: string | null;
  isSimulated: boolean;
}

export interface Detection {
  id: string;
  gas: string;
  lon: number;
  lat: number;
  region: string | null;
  observedAtUtc: string;
  publishedAtUtc: string | null;
  instrument: string;
  platform: string | null;
  emissionRateKgHr: number | null;
  emissionUncertaintyKgHr: number | null;
  concentrationPpmM: number | null;
  windSpeedMs: number | null;
  windDirectionDeg: number | null;
  sector: string | null;
  dataSource: 'Carbon Mapper' | 'UNEP IMEO';
  fetchedAtUtc: string;
  stage: Stage;
  hasSimulatedEntries: boolean;
  countsTowardImpact: boolean;
  simulatedNotificationDelayDays: number;
  sourceContext: SourceContext;
  lifecycleEntries: LifecycleEntry[];
}

export type AssumptionKey =
  | 'field_visit_cost'
  | 'chance_still_active_pct'
  | 'value_finding_leak';

export interface Assumption {
  key: AssumptionKey;
  label: string;
  value: number;
  unit: string;
  evidenceLabel: EvidenceLabel;
  sourceRef: string | null;
  setBy: 'Default' | 'User-edited';
  defaultValue: number;
}

export interface TriageResult {
  recommendation: RecommendationAction;
  inputsUsed: string[];
  rulesFired: string[];
  unknowns: string[];
  expectedValue: number;
  expectedValueFormula: string;
  assumptionsUsed: Assumption[];
  label: 'Model estimate';
}

export interface CompareMetrics {
  visits: number;
  totalSimulatedCost: number;
  activeEmissionsFound: number;
  costPerActiveEmission: number;
}

export interface CompareRow {
  arrivalOrder: number;
  plumeId: string;
  plumesOrder: number | null;
  recommendation: RecommendationAction;
  delayDaysSimulated: number;
}

export interface CompareResponse {
  assumptions: Assumption[];
  detectionCount: number;
  plannedCount: number;
  before: CompareMetrics;
  after: CompareMetrics;
  rows: CompareRow[];
}

export interface DetectionFilters {
  dateFrom: string;
  dateTo: string;
  region: string;
  sector: string;
  instrument: string;
  sortBy: 'observed_desc' | 'observed_asc' | 'stage';
}

export interface DataStatusMeta {
  isSnapshot: boolean;
  snapshotTimeUtc: string | null;
  sourceMode: 'live' | 'snapshot' | 'ui-stub';
}
