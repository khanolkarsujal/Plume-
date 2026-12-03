import type { Detection } from '../lib/types';
import { CardSourceFooter, MissingValue } from '../ui/Provenance';

export function SourceContextCard({ detection }: { detection: Detection }) {
  const { persistenceRatio, positiveDetects, nullDetects } =
    detection.sourceContext;

  return (
    <section
      aria-labelledby="source-context-heading"
      className="rounded-lg border border-line bg-surface-card p-5"
    >
      <h2
        id="source-context-heading"
        className="text-[20px] font-semibold text-ink"
      >
        Source context
      </h2>

      <dl className="mt-4 space-y-3 text-[15px]">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Persistence</dt>
          <dd className="font-mono text-ink tabular-nums">
            {persistenceRatio !== null ? (
              `${Math.round(persistenceRatio * 100)}%`
            ) : (
              <MissingValue />
            )}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Positive detects</dt>
          <dd className="font-mono text-ink tabular-nums">
            {positiveDetects !== null ? positiveDetects : <MissingValue />}
          </dd>
        </div>

        <div className="grid grid-cols-1 gap-1 sm:grid-cols-[180px_1fr]">
          <dt className="font-medium text-ink-muted">Null detects</dt>
          <dd className="font-mono text-ink tabular-nums">
            {nullDetects !== null ? nullDetects : <MissingValue />}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-[14px] text-ink-muted">
        What these mean: persistence is plumes detected divided by unobscured
        overpasses. A null detect is a good-conditions overpass with no
        detection.
      </p>

      <CardSourceFooter
        dataSource={detection.dataSource}
        fetchedAtUtc={detection.fetchedAtUtc}
      />
    </section>
  );
}
