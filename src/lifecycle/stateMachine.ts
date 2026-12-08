import type {
  LifecycleRecord,
  LifecycleStage,
  StageNavStatus,
} from './types';

export function canTransitionToConfirmation(
  record: LifecycleRecord | null
): boolean {
  return Boolean(record?.indication);
}

export function canTransitionToRepair(
  record: LifecycleRecord | null
): boolean {
  return Boolean(
    record?.indication &&
      record.confirmation &&
      record.confirmation.outcome === 'Confirmed active leak'
  );
}

export function canTransitionToValidation(
  record: LifecycleRecord | null
): boolean {
  if (!canTransitionToRepair(record) || !record?.repair) {
    return false;
  }

  const hasRepairOrDeferral =
    record.repair.actionTaken === 'repaired' ||
    (record.repair.actionTaken === 'deferred' &&
      Boolean(record.repair.deferralReason));

  return (
    hasRepairOrDeferral &&
    Boolean(record.repair.postRepairEvidenceStatus)
  );
}

export function canAccessStage(
  record: LifecycleRecord | null,
  stage: LifecycleStage
): boolean {
  switch (stage) {
    case 'Indication':
      return true;
    case 'Confirmation':
      return canTransitionToConfirmation(record);
    case 'Repair':
      return canTransitionToRepair(record);
    case 'Validation':
      return canTransitionToValidation(record);
  }
}

export function getBlockingReason(
  record: LifecycleRecord | null,
  stage: LifecycleStage
): string | null {
  if (canAccessStage(record, stage)) {
    return null;
  }

  switch (stage) {
    case 'Confirmation':
      return 'Select a public plume on Indication (/) before starting Confirmation.';
    case 'Repair':
      return 'Repair requires a saved Confirmation outcome of "Confirmed active leak".';
    case 'Validation':
      return 'Validation requires saved repair details (or documented deferral) and post-repair evidence status.';
    default:
      return null;
  }
}

export function getStageNavStatus(
  record: LifecycleRecord | null,
  stage: LifecycleStage,
  activeStage: LifecycleStage
): StageNavStatus {
  if (stage === activeStage) {
    return 'current';
  }

  if (!canAccessStage(record, stage)) {
    return 'blocked';
  }

  if (stage === 'Indication' && record?.indication) {
    return 'completed';
  }
  if (stage === 'Confirmation' && record?.confirmation) {
    return 'completed';
  }
  if (stage === 'Repair' && record?.repair) {
    return 'completed';
  }
  if (stage === 'Validation' && record?.validation) {
    return 'completed';
  }

  return 'blocked';
}
