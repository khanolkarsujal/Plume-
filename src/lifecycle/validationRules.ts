import type {
  LifecycleRecord,
  SatelliteEvidenceRecord,
  ValidationVerdict,
} from './types';

export interface GroundComparisonResult {
  compatible: boolean;
  mismatchWarning: string | null;
  groundVerdict: 'reduced_or_zero' | 'still_emitting' | 'missing_data' | 'incompatible';
}

export interface OverallValidationEvaluation {
  verdict: ValidationVerdict;
  reasons: string[];
  ground: GroundComparisonResult;
  cutoffDateUtc: string | null;
}

export function evaluateGroundComparison(
  record: LifecycleRecord
): GroundComparisonResult {
  const beforeRate = record.indication?.emissionRateKgHr ?? null;
  const repair = record.repair;

  if (!repair || repair.postRepairValue === null || !repair.postRepairMethod) {
    return {
      compatible: false,
      mismatchWarning: null,
      groundVerdict: 'missing_data',
    };
  }

  const afterUnit = (repair.postRepairUnit || '').trim().toLowerCase();
  const isKgHr = afterUnit === 'kg/hr' || afterUnit === 'kghr';

  if (beforeRate !== null && !isKgHr) {
    return {
      compatible: false,
      mismatchWarning: `Unit mismatch: baseline is in kg/hr while post-repair measurement is in "${repair.postRepairUnit ?? 'unknown'}". Cannot silently compare unlike units.`,
      groundVerdict: 'incompatible',
    };
  }

  if (repair.postRepairValue <= 0) {
    return {
      compatible: true,
      mismatchWarning: null,
      groundVerdict: 'reduced_or_zero',
    };
  }

  if (beforeRate !== null && repair.postRepairValue < beforeRate * 0.2) {
    return {
      compatible: true,
      mismatchWarning: null,
      groundVerdict: 'reduced_or_zero',
    };
  }

  return {
    compatible: true,
    mismatchWarning: null,
    groundVerdict: 'still_emitting',
  };
}

export function filterPostRepairSatelliteEvidence(
  observations: SatelliteEvidenceRecord[],
  cutoffDateUtc: string | null
): SatelliteEvidenceRecord[] {
  if (!cutoffDateUtc) return observations;
  const cutoffMs = Date.parse(cutoffDateUtc);
  if (Number.isNaN(cutoffMs)) return observations;

  return observations.filter((obs) => {
    if (!obs.acquisitionTimestampUtc) return false;
    const obsMs = Date.parse(obs.acquisitionTimestampUtc);
    return !Number.isNaN(obsMs) && obsMs > cutoffMs;
  });
}

export function evaluateOverallValidation(
  record: LifecycleRecord,
  satelliteFollowUp: SatelliteEvidenceRecord[]
): OverallValidationEvaluation {
  const cutoffDateUtc =
    record.repair?.postRepairDateUtc ?? record.repair?.inspectionDateUtc ?? null;
  const ground = evaluateGroundComparison(record);
  const reasons: string[] = [];

  if (ground.groundVerdict === 'missing_data') {
    reasons.push('Post-repair ground measurement is missing.');
    return { verdict: 'Needs data', reasons, ground, cutoffDateUtc };
  }

  if (ground.groundVerdict === 'incompatible') {
    reasons.push(
      ground.mismatchWarning ?? 'Post-repair units/methods are incompatible with baseline.'
    );
    return { verdict: 'Needs data', reasons, ground, cutoffDateUtc };
  }

  if (ground.groundVerdict === 'still_emitting') {
    reasons.push(
      'Post-repair ground measurement still indicates active emissions; technician claim cannot override conflicting measurement.'
    );
    return { verdict: 'Not verified', reasons, ground, cutoffDateUtc };
  }

  const postCutoffSat = filterPostRepairSatelliteEvidence(
    satelliteFollowUp,
    cutoffDateUtc
  );
  const anySatDetected = postCutoffSat.some((s) => s.status === 'detected');
  const anySatNoDetection = postCutoffSat.some((s) => s.status === 'no_detection');

  if (anySatDetected) {
    reasons.push(
      'Ground measurement shows reduction, but post-repair satellite follow-up still detected a plume.'
    );
    return { verdict: 'Not verified', reasons, ground, cutoffDateUtc };
  }

  if (anySatNoDetection) {
    reasons.push(
      'Ground measurement and post-repair satellite follow-up both show no active emission.'
    );
    return { verdict: 'Verified', reasons, ground, cutoffDateUtc };
  }

  reasons.push(
    'Ground measurement shows reduction/zero, but post-repair satellite follow-up has no usable clear-sky observation after the cutoff date.'
  );
  return { verdict: 'Partly verified', reasons, ground, cutoffDateUtc };
}
