import type { Detection, Stage } from './types';

export function formatUtcDateTime(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const min = String(date.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min} UTC`;
}

export function formatUtcDate(isoUtc: string): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  const yyyy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function addDaysToUtcDate(isoUtc: string, days: number): string {
  const date = new Date(isoUtc);
  if (Number.isNaN(date.getTime())) {
    return isoUtc;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return formatUtcDate(date.toISOString());
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Coordinates are stored in GeoJSON order [lon, lat] for the map
 * and displayed as "lat, lon" in text.
 */
export function toGeoJsonLngLat(detection: Pick<Detection, 'lon' | 'lat'>): [number, number] {
  return [detection.lon, detection.lat];
}

export function formatLatLonText(detection: Pick<Detection, 'lon' | 'lat'>): string {
  return `${detection.lat.toFixed(4)}, ${detection.lon.toFixed(4)}`;
}

export function getStageStatusSentence(detection: Detection): string {
  const stage: Stage = detection.stage;
  switch (stage) {
    case 'Indication':
      return 'Current stage: Indication. Not yet confirmed.';
    case 'Confirmation': {
      const latestConfirmation = [...detection.lifecycleEntries]
        .reverse()
        .find((entry) => entry.entryType === 'confirmation');
      if (latestConfirmation?.confirmationOutcome === 'Confirmed active leak') {
        return 'Current stage: Confirmation. Active leak confirmed by crew.';
      }
      if (
        latestConfirmation?.confirmationOutcome ===
        'Not active at the time of the visit'
      ) {
        return 'Current stage: Confirmation. Not active at visit; unresolved.';
      }
      return `Current stage: Confirmation. ${latestConfirmation?.confirmationOutcome ?? 'Crew outcome recorded'}.`;
    }
    case 'Repair':
      return 'Current stage: Repair. Validation still required.';
    case 'Validation':
      return detection.countsTowardImpact
        ? 'Current stage: Validation. Validated by follow-up survey.'
        : 'Current stage: Validation. Follow-up survey recorded.';
    default: {
      const exhaustiveCheck: never = stage;
      return exhaustiveCheck;
    }
  }
}

export function hasConfirmedActiveLeak(detection: Detection): boolean {
  return detection.lifecycleEntries.some(
    (entry) =>
      entry.entryType === 'confirmation' &&
      entry.confirmationOutcome === 'Confirmed active leak',
  );
}
