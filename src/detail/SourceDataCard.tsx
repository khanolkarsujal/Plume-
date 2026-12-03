import {
  formatLatLonText,
  formatNumber,
  formatUtcDate,
  formatUtcDateTime,
} from '../lib/format';
import type { Detection } from '../lib/types';
import { CardSourceFooter, MissingValue, Notice } from '../ui/Provenance';

export function SourceDataCard({ detection }: { detection: Detection }) {
  return (
    <section
      aria-labelledby="source-data-heading"
      className="rounded-lg border border-line bg-surface-card p-5"
    >
      <h2 id="source-data-heading" className="text-[20px] font-semibold text-ink">
        Source data
      </h2>

      <dl className="mt-4 space-y-3 text-[15px]">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Plume ID</dt>
          <dd className="font-mono text-ink break-all">{detection.id}</dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Gas</dt>
          <dd className="text-ink">{detection.gas}</dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Coordinates</dt>
          <dd>
            <span className="font-mono text-ink">
              {formatLatLonText(detection)}
            </span>
            <Notice variant="info" lead="Approximate location." className="mt-2">
              It does not identify the exact leaking component.
            </Notice>
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Observed</dt>
          <dd className="font-mono text-ink">
            {formatUtcDateTime(detection.observedAtUtc)}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Published</dt>
          <dd className="font-mono text-ink">
            {detection.publishedAtUtc ? (
              formatUtcDate(detection.publishedAtUtc)
            ) : (
              <MissingValue />
            )}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Instrument</dt>
          <dd className="text-ink">
            {detection.instrument}
            {detection.platform ? ` (${detection.platform})` : ''}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Sector</dt>
          <dd className="text-ink">
            {detection.sector ?? <MissingValue />}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Wind speed</dt>
          <dd className="font-mono text-ink tabular-nums">
            {detection.windSpeedMs !== null ? (
              `${detection.windSpeedMs} m/s`
            ) : (
              <MissingValue />
            )}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Wind direction</dt>
          <dd className="font-mono text-ink tabular-nums">
            {detection.windDirectionDeg !== null ? (
              `${detection.windDirectionDeg}°`
            ) : (
              <MissingValue />
            )}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Concentration</dt>
          <dd className="font-mono text-ink tabular-nums">
            {detection.concentrationPpmM !== null ? (
              `${formatNumber(detection.concentrationPpmM)} ppm·m (separate from emission rate)`
            ) : (
              <MissingValue />
            )}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 border-t border-line pt-3 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Emission estimate</dt>
          <dd>
            {detection.emissionRateKgHr !== null ? (
              <span className="font-mono font-medium text-ink tabular-nums">
                {formatNumber(detection.emissionRateKgHr)} kg/hr{' '}
                {detection.emissionUncertaintyKgHr !== null ? (
                  <span>
                    &plusmn; {formatNumber(detection.emissionUncertaintyKgHr)} kg/hr
                  </span>
                ) : (
                  <span className="font-sans text-[14px] font-normal text-ink-muted">
                    (uncertainty: <MissingValue />)
                  </span>
                )}
              </span>
            ) : (
              <MissingValue />
            )}
            <Notice variant="info" lead="Single observation." className="mt-2">
              This is an estimate from one overpass. It is not a total, and it
              is not an annual figure.
            </Notice>
          </dd>
        </div>
      </dl>

      <CardSourceFooter
        dataSource={detection.dataSource}
        fetchedAtUtc={detection.fetchedAtUtc}
      />
    </section>
  );
}
