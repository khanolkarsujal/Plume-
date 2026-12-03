import { Database } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatUtcDate } from '../lib/format';
import type { Detection, DetectionFilters } from '../lib/types';
import { SimulatedTag, SourceAttribution } from '../ui/Provenance';
import { StageBadge } from '../ui/StageBadge';

interface DetectionListProps {
  detections: Detection[];
  loading: boolean;
  isSnapshot: boolean;
  sortBy: DetectionFilters['sortBy'];
  onSortChange: (sortBy: DetectionFilters['sortBy']) => void;
  onHoverChange: (id: string | null) => void;
  onClearFilters: () => void;
}

export function DetectionList({
  detections,
  loading,
  isSnapshot,
  sortBy,
  onSortChange,
  onHoverChange,
  onClearFilters,
}: DetectionListProps) {
  return (
    <section
      aria-label="Detection list"
      className="flex flex-col rounded-lg border border-line bg-surface-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4">
        <div className="flex items-center gap-2">
          <h2 className="text-[18px] font-semibold text-ink tabular-nums">
            Detections ({detections.length})
          </h2>
          {isSnapshot && (
            <span className="inline-flex items-center gap-1 rounded-full border border-warn-line bg-warn-bg px-2 py-0.5 text-[13px] font-medium text-warn-text">
              <Database className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Snapshot</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="detection-sort"
            className="text-[14px] text-ink-muted"
          >
            Sorted by:
          </label>
          <select
            id="detection-sort"
            value={sortBy}
            onChange={(e) =>
              onSortChange(e.target.value as DetectionFilters['sortBy'])
            }
            className="h-9 rounded border border-line-strong bg-surface-card px-2 text-[14px] text-ink"
          >
            <option value="observed_desc">Obs. date (newest)</option>
            <option value="observed_asc">Obs. date (oldest)</option>
            <option value="stage">Lifecycle stage</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 p-4" aria-label="Loading detections">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded border border-line bg-surface-soft"
            />
          ))}
        </div>
      ) : detections.length === 0 ? (
        <div className="p-6 text-center">
          <p className="text-[15px] text-ink-muted">
            No detections match these filters.
          </p>
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-3 text-[15px] font-medium text-accent hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-line sm:max-h-[488px] sm:overflow-y-auto">
          {detections.map((detection) => (
            <li
              key={detection.id}
              onMouseEnter={() => onHoverChange(detection.id)}
              onMouseLeave={() => onHoverChange(null)}
            >
              <Link
                to={`/detection/${encodeURIComponent(detection.id)}`}
                onFocus={() => onHoverChange(detection.id)}
                onBlur={() => onHoverChange(null)}
                className="block p-4 transition-colors hover:bg-surface-soft focus-visible:bg-accent-tint"
              >
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <StageBadge stage={detection.stage} />
                  {detection.hasSimulatedEntries && <SimulatedTag />}
                </div>
                <p className="font-mono text-[15px] font-medium text-ink break-all">
                  {detection.id}
                </p>
                <p className="mt-1 text-[14px] text-ink-muted">
                  Observed {formatUtcDate(detection.observedAtUtc)} &middot;{' '}
                  {detection.instrument}
                </p>
                <SourceAttribution
                  dataSource={detection.dataSource}
                  plumeId={detection.id}
                  fetchedAtUtc={detection.fetchedAtUtc}
                  className="mt-1 text-[13px]"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
