import { formatNumber, formatUtcDateTime } from './format';
import { DEFAULT_ASSUMPTIONS, INITIAL_DETECTIONS } from './sampleData';
import type {
  Assumption,
  CompareResponse,
  CompareRow,
  ConfirmationOutcome,
  Detection,
  DetectionFilters,
  InspectionMethod,
  LifecycleEntry,
  RecommendationAction,
  RepairComplexity,
  TriageResult,
  ValidationResult,
} from './types';

function cloneDetection(d: Detection): Detection {
  return {
    ...d,
    sourceContext: { ...d.sourceContext },
    lifecycleEntries: d.lifecycleEntries.map((entry) => ({ ...entry })),
  };
}

let detectionsStore: Detection[] = INITIAL_DETECTIONS.map(cloneDetection);
let assumptionsStore: Assumption[] = DEFAULT_ASSUMPTIONS.map((a) => ({ ...a }));

export function resetDemoStub(): void {
  detectionsStore = INITIAL_DETECTIONS.map(cloneDetection);
  assumptionsStore = DEFAULT_ASSUMPTIONS.map((a) => ({ ...a }));
}

function getAssumptionValue(assumptions: Assumption[], key: Assumption['key']): number {
  const found = assumptions.find((a) => a.key === key);
  return found ? found.value : 0;
}

export function stubListDetections(filters?: Partial<DetectionFilters>): Detection[] {
  let list = detectionsStore.map(cloneDetection);

  if (filters?.dateFrom) {
    list = list.filter((d) => d.observedAtUtc.slice(0, 10) >= filters.dateFrom!);
  }
  if (filters?.dateTo) {
    list = list.filter((d) => d.observedAtUtc.slice(0, 10) <= filters.dateTo!);
  }
  if (filters?.region && filters.region !== 'All') {
    list = list.filter((d) => (d.region ?? 'Not provided') === filters.region);
  }
  if (filters?.sector && filters.sector !== 'All') {
    list = list.filter((d) => (d.sector ?? 'Not provided') === filters.sector);
  }
  if (filters?.instrument && filters.instrument !== 'All') {
    list = list.filter((d) => d.instrument === filters.instrument);
  }

  const sortBy = filters?.sortBy ?? 'observed_desc';
  if (sortBy === 'observed_desc') {
    list.sort((a, b) => b.observedAtUtc.localeCompare(a.observedAtUtc));
  } else if (sortBy === 'observed_asc') {
    list.sort((a, b) => a.observedAtUtc.localeCompare(b.observedAtUtc));
  } else {
    const order = { Indication: 0, Confirmation: 1, Repair: 2, Validation: 3 };
    list.sort((a, b) => order[a.stage] - order[b.stage]);
  }

  return list;
}

export function stubGetDetection(id: string): Detection | null {
  const found = detectionsStore.find((d) => d.id === id);
  return found ? cloneDetection(found) : null;
}

export function stubUpdateDelay(id: string, delayDays: number): Detection {
  const index = detectionsStore.findIndex((d) => d.id === id);
  if (index === -1) {
    throw new Error("We couldn't find this detection.");
  }
  const cleanDelay = Math.max(0, Math.round(delayDays));
  detectionsStore[index] = {
    ...detectionsStore[index],
    simulatedNotificationDelayDays: cleanDelay,
  };
  return cloneDetection(detectionsStore[index]);
}

export function stubGetAssumptions(): Assumption[] {
  return assumptionsStore.map((a) => ({ ...a }));
}

export function stubUpdateAssumptions(
  updates: Array<{ key: Assumption['key']; value: number }>,
): Assumption[] {
  assumptionsStore = assumptionsStore.map((item) => {
    const patch = updates.find((u) => u.key === item.key);
    if (!patch) return { ...item };
    const isDefault = patch.value === item.defaultValue;
    return {
      ...item,
      value: patch.value,
      setBy: isDefault ? 'Default' : 'User-edited',
    };
  });
  return stubGetAssumptions();
}

export function stubResetAssumptions(): Assumption[] {
  assumptionsStore = DEFAULT_ASSUMPTIONS.map((a) => ({ ...a }));
  return stubGetAssumptions();
}

export function stubRunTriage(
  detection: Detection,
  assumptionsOverride?: Assumption[],
): TriageResult {
  const assumptions = (assumptionsOverride ?? assumptionsStore).map((a) => ({ ...a }));
  const visitCost = getAssumptionValue(assumptions, 'field_visit_cost');
  const chancePct = getAssumptionValue(assumptions, 'chance_still_active_pct');
  const valueLeak = getAssumptionValue(assumptions, 'value_finding_leak');

  const baseProb = Math.max(0, Math.min(1, chancePct / 100));
  const persistence = detection.sourceContext.persistenceRatio;
  const delay = detection.simulatedNotificationDelayDays;

  // Adjust illustrative probability slightly for persistence/delay only in demo stub,
  // keeping base assumption formula transparent when persistence is missing.
  const effectiveProb =
    persistence !== null
      ? Math.max(0.05, Math.min(0.95, (baseProb + persistence) / 2))
      : baseProb;

  const expectedValue = Math.round(effectiveProb * valueLeak - visitCost);
  const expectedValueFormula =
    persistence !== null
      ? `${Math.round(effectiveProb * 100)}% (blended ${chancePct}% hypothesis and ${Math.round(persistence * 100)}% source persistence) x ${formatNumber(valueLeak)} - ${formatNumber(visitCost)}`
      : `${chancePct}% x ${formatNumber(valueLeak)} (value of finding an active leak) - ${formatNumber(visitCost)} (visit)`;

  let recommendation: RecommendationAction;
  const rulesFired: string[] = [];

  if (expectedValue > 0 && delay <= 21) {
    recommendation = 'Investigate now';
    rulesFired.push(
      'Expected value of a visit is above zero under these assumptions',
    );
    rulesFired.push(
      'Delay is within the window the assumptions treat as likely active',
    );
  } else if (expectedValue <= 0 && delay >= 22 && (persistence === null || persistence < 0.25)) {
    recommendation = 'Deprioritize';
    rulesFired.push(
      'Expected value of a visit is below zero under these assumptions',
    );
    rulesFired.push(
      'Simulated delay is long and persistence is low or not provided',
    );
  } else {
    recommendation = 'Re-survey first';
    if (expectedValue <= 0) {
      rulesFired.push(
        'Expected value of a visit is below zero under these assumptions',
      );
    } else {
      rulesFired.push(
        'Expected value is positive, but delay exceeds 21 days',
      );
    }
    if (persistence === null) {
      rulesFired.push('Delay is long or source persistence is not provided');
    } else {
      rulesFired.push(
        `Source persistence is ${Math.round(persistence * 100)}%, supporting re-survey before dispatch`,
      );
    }
  }

  const inputsUsed: string[] = [
    `Notification delay: ${delay} days (simulated)`,
    detection.emissionRateKgHr !== null
      ? `Emission estimate: ${formatNumber(detection.emissionRateKgHr)} kg/hr, single observation`
      : 'Emission estimate: not provided',
    detection.emissionUncertaintyKgHr !== null
      ? `Uncertainty: ${formatNumber(detection.emissionUncertaintyKgHr)} kg/hr`
      : 'Uncertainty: not provided',
    persistence !== null
      ? `Persistence: ${Math.round(persistence * 100)}% (${detection.sourceContext.positiveDetects ?? 'not provided'} positive, ${detection.sourceContext.nullDetects ?? 'not provided'} null)`
      : 'Persistence: not provided',
  ];

  const unknowns: string[] = [];
  if (persistence === null) {
    unknowns.push('Whether the source emits regularly (persistence not provided)');
  }
  if (detection.emissionUncertaintyKgHr === null) {
    unknowns.push('Magnitude bounds (emission uncertainty not provided)');
  }
  if (detection.sector === null) {
    unknowns.push('Facility sector (not provided by source)');
  }
  unknowns.push('Whether the plume is still active today');
  unknowns.push('Whether the detection is a false positive');

  return {
    recommendation,
    inputsUsed,
    rulesFired,
    unknowns,
    expectedValue,
    expectedValueFormula,
    assumptionsUsed: assumptions,
    label: 'Model estimate',
  };
}

export type AddLifecyclePayload =
  | {
      entryType: 'dispatch';
      date: string;
      crewSent: boolean;
      inspectionMethod: InspectionMethod;
      notes: string;
    }
  | {
      entryType: 'confirmation';
      date: string;
      confirmationOutcome: ConfirmationOutcome;
      notes: string;
    }
  | {
      entryType: 'repair';
      date: string;
      repairDescription: string;
      repairComplexity: RepairComplexity;
      notes: string;
    }
  | {
      entryType: 'validation';
      date: string;
      validationResult: ValidationResult;
      notes: string;
    };

export function stubAddLifecycleEntry(
  detectionId: string,
  payload: AddLifecyclePayload,
): Detection {
  const index = detectionsStore.findIndex((d) => d.id === detectionId);
  if (index === -1) {
    throw new Error("We couldn't find this detection.");
  }

  const current = detectionsStore[index];
  if (!payload.date.trim()) {
    throw new Error('A date is required before saving this entry.');
  }

  const id = `le-${Date.now()}`;
  let nextStage = current.stage;
  let nextCountsTowardImpact = current.countsTowardImpact;
  let newEntry: LifecycleEntry;

  if (payload.entryType === 'dispatch') {
    newEntry = {
      id,
      detectionId,
      stage: 'Indication',
      date: payload.date,
      entryType: 'dispatch',
      crewSent: payload.crewSent,
      inspectionMethod: payload.inspectionMethod,
      notes: payload.notes.trim() || null,
      isSimulated: true,
    };
  } else if (payload.entryType === 'confirmation') {
    nextStage = 'Confirmation';
    newEntry = {
      id,
      detectionId,
      stage: 'Confirmation',
      date: payload.date,
      entryType: 'confirmation',
      confirmationOutcome: payload.confirmationOutcome,
      notes: payload.notes.trim() || null,
      isSimulated: true,
    };
  } else if (payload.entryType === 'repair') {
    const confirmedActive = current.lifecycleEntries.some(
      (e) =>
        e.entryType === 'confirmation' &&
        e.confirmationOutcome === 'Confirmed active leak',
    );
    if (!confirmedActive) {
      throw new Error('Confirm an active leak to log a repair.');
    }
    if (!payload.repairDescription.trim()) {
      throw new Error('Describe what was repaired before saving.');
    }
    nextStage = 'Repair';
    // Repair alone never counts toward impact estimate.
    nextCountsTowardImpact = false;
    newEntry = {
      id,
      detectionId,
      stage: 'Repair',
      date: payload.date,
      entryType: 'repair',
      repairDescription: payload.repairDescription.trim(),
      repairComplexity: payload.repairComplexity,
      notes: payload.notes.trim() || null,
      isSimulated: true,
    };
  } else {
    if (current.stage !== 'Repair' && current.stage !== 'Validation') {
      throw new Error('Log a repair before recording a follow-up survey.');
    }
    nextStage = 'Validation';
    nextCountsTowardImpact =
      payload.validationResult === 'No emission found after the repair';
    newEntry = {
      id,
      detectionId,
      stage: 'Validation',
      date: payload.date,
      entryType: 'validation',
      validationResult: payload.validationResult,
      notes: payload.notes.trim() || null,
      isSimulated: true,
    };
  }

  detectionsStore[index] = {
    ...current,
    stage: nextStage,
    hasSimulatedEntries: true,
    countsTowardImpact: nextCountsTowardImpact,
    lifecycleEntries: [...current.lifecycleEntries, newEntry],
  };

  return cloneDetection(detectionsStore[index]);
}

export function stubGetCompare(assumptionsOverride?: Assumption[]): CompareResponse {
  const assumptions = (assumptionsOverride ?? assumptionsStore).map((a) => ({ ...a }));
  const visitCost = getAssumptionValue(assumptions, 'field_visit_cost');
  const chancePct = getAssumptionValue(assumptions, 'chance_still_active_pct');
  const baseProb = Math.max(0, Math.min(1, chancePct / 100));

  const arrivalSorted = [...detectionsStore].sort((a, b) =>
    a.observedAtUtc.localeCompare(b.observedAtUtc),
  );

  const triaged = arrivalSorted.map((d, idx) => {
    const result = stubRunTriage(d, assumptions);
    const p =
      d.sourceContext.persistenceRatio !== null
        ? Math.max(0.05, Math.min(0.95, (baseProb + d.sourceContext.persistenceRatio) / 2))
        : baseProb;
    return {
      detection: d,
      arrivalOrder: idx + 1,
      triage: result,
      prob: p,
    };
  });

  const investigatedInAfter = triaged.filter(
    (item) => item.triage.recommendation !== 'Deprioritize',
  );
  const rankMap = new Map<string, number>();
  [...investigatedInAfter]
    .sort((a, b) => b.triage.expectedValue - a.triage.expectedValue)
    .forEach((item, idx) => {
      rankMap.set(item.detection.id, idx + 1);
    });

  const beforeVisits = triaged.length;
  const beforeCost = beforeVisits * visitCost;
  const beforeActive = Number(
    triaged.reduce((sum, item) => sum + item.prob, 0).toFixed(1),
  );
  const beforeCostPerActive =
    beforeActive > 0 ? Math.round(beforeCost / beforeActive) : 0;

  const afterVisits = investigatedInAfter.length;
  const afterCost = afterVisits * visitCost;
  const afterActive = Number(
    investigatedInAfter.reduce((sum, item) => sum + item.prob, 0).toFixed(1),
  );
  const afterCostPerActive =
    afterActive > 0 ? Math.round(afterCost / afterActive) : 0;

  const rows: CompareRow[] = triaged.map((item) => ({
    arrivalOrder: item.arrivalOrder,
    plumeId: item.detection.id,
    plumesOrder: rankMap.get(item.detection.id) ?? null,
    recommendation: item.triage.recommendation,
    delayDaysSimulated: item.detection.simulatedNotificationDelayDays,
  }));

  return {
    assumptions,
    detectionCount: triaged.length,
    plannedCount: 10,
    before: {
      visits: beforeVisits,
      totalSimulatedCost: beforeCost,
      activeEmissionsFound: beforeActive,
      costPerActiveEmission: beforeCostPerActive,
    },
    after: {
      visits: afterVisits,
      totalSimulatedCost: afterCost,
      activeEmissionsFound: afterActive,
      costPerActiveEmission: afterCostPerActive,
    },
    rows,
  };
}

export function stubExportDetection(id: string): Record<string, unknown> {
  const detection = stubGetDetection(id);
  if (!detection) {
    throw new Error("We couldn't find this detection.");
  }
  const triage = stubRunTriage(detection);
  return {
    exportedAtUtc: new Date().toISOString(),
    attribution: {
      dataSource: detection.dataSource,
      plumeId: detection.id,
      fetchedAtUtc: detection.fetchedAtUtc,
      fetchedAtDisplay: formatUtcDateTime(detection.fetchedAtUtc),
      notice:
        'Public historical data released about 30 days after acquisition. Non-commercial prototype.',
    },
    currentStage: detection.stage,
    countsTowardImpactEstimate: detection.countsTowardImpact,
    hasSimulatedEntries: detection.hasSimulatedEntries,
    detection: {
      id: detection.id,
      gas: detection.gas,
      coordinates: { lat: detection.lat, lon: detection.lon, approximate: true },
      observedAtUtc: detection.observedAtUtc,
      publishedAtUtc: detection.publishedAtUtc,
      instrument: detection.instrument,
      platform: detection.platform,
      emissionRateKgHr: detection.emissionRateKgHr,
      emissionUncertaintyKgHr: detection.emissionUncertaintyKgHr,
      emissionRateNote:
        'Single-observation estimate. Not a total or annual figure.',
      concentrationPpmM: detection.concentrationPpmM,
      windSpeedMs: detection.windSpeedMs,
      windDirectionDeg: detection.windDirectionDeg,
      sector: detection.sector,
      sourceContext: detection.sourceContext,
      simulatedNotificationDelayDays: detection.simulatedNotificationDelayDays,
    },
    triage,
    lifecycleEntries: detection.lifecycleEntries,
  };
}
