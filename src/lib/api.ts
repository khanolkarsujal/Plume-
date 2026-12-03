import {
  type AddLifecyclePayload,
  stubAddLifecycleEntry,
  stubExportDetection,
  stubGetAssumptions,
  stubGetCompare,
  stubGetDetection,
  stubListDetections,
  stubResetAssumptions,
  stubRunTriage,
  stubUpdateAssumptions,
  stubUpdateDelay,
} from './demoStub';
import type {
  Assumption,
  CompareResponse,
  DataStatusMeta,
  Detection,
  DetectionFilters,
  TriageResult,
} from './types';

/**
 * Frontend API client matching the proposed endpoints in architecture.md.
 * In this UI-only build (no backend running), calls resolve against the in-memory
 * demo stub so every screen and state works interactively without localStorage.
 */
export const DATA_STATUS_META: DataStatusMeta = {
  isSnapshot: true,
  snapshotTimeUtc: '2026-12-03T09:14:00Z',
  sourceMode: 'ui-stub',
};

export async function fetchDetections(
  filters?: Partial<DetectionFilters>,
): Promise<Detection[]> {
  return stubListDetections(filters);
}

export async function fetchDetection(id: string): Promise<Detection | null> {
  return stubGetDetection(id);
}

export async function updateNotificationDelay(
  id: string,
  delayDays: number,
): Promise<Detection> {
  return stubUpdateDelay(id, delayDays);
}

export async function fetchAssumptions(): Promise<Assumption[]> {
  return stubGetAssumptions();
}

export async function saveAssumptions(
  updates: Array<{ key: Assumption['key']; value: number }>,
): Promise<Assumption[]> {
  return stubUpdateAssumptions(updates);
}

export async function resetAssumptions(): Promise<Assumption[]> {
  return stubResetAssumptions();
}

export async function runTriage(
  detection: Detection,
  assumptionsOverride?: Assumption[],
): Promise<TriageResult> {
  return stubRunTriage(detection, assumptionsOverride);
}

export async function postLifecycleEntry(
  detectionId: string,
  payload: AddLifecyclePayload,
): Promise<Detection> {
  return stubAddLifecycleEntry(detectionId, payload);
}

export async function fetchCompare(
  assumptionsOverride?: Assumption[],
): Promise<CompareResponse> {
  return stubGetCompare(assumptionsOverride);
}

export async function fetchExportRecord(
  detectionId: string,
): Promise<Record<string, unknown>> {
  return stubExportDetection(detectionId);
}
