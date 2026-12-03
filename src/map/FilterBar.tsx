import { ListFilter } from 'lucide-react';
import { useState } from 'react';
import type { DetectionFilters } from '../lib/types';

interface FilterBarProps {
  filters: DetectionFilters;
  regions: string[];
  sectors: string[];
  instruments: string[];
  totalShown: number;
  onChange: (next: DetectionFilters) => void;
  onClear: () => void;
}

export function FilterBar({
  filters,
  regions,
  sectors,
  instruments,
  totalShown,
  onChange,
  onClear,
}: FilterBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeCount = [
    filters.dateFrom !== '',
    filters.dateTo !== '',
    filters.region !== 'All',
    filters.sector !== 'All',
    filters.instrument !== 'All',
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Detection filters"
      className="mb-4 rounded-lg border border-line bg-surface-card p-4"
    >
      <div className="flex items-center justify-between gap-3 sm:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 items-center gap-2 rounded border border-line-strong bg-surface-card px-3 text-[15px] font-medium text-ink hover:bg-surface-soft"
        >
          <ListFilter className="h-4 w-4" aria-hidden="true" />
          <span>Filters{activeCount > 0 ? ` (${activeCount})` : ''}</span>
        </button>
        <p className="text-[14px] font-medium text-ink-muted tabular-nums">
          {totalShown} {totalShown === 1 ? 'detection' : 'detections'}
        </p>
      </div>

      <div
        className={`${
          mobileOpen ? 'mt-3 flex' : 'hidden'
        } flex-wrap items-end gap-3 sm:flex`}
      >
        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-date-from"
            className="text-[14px] font-medium text-ink"
          >
            Date from
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) =>
              onChange({ ...filters, dateFrom: e.target.value })
            }
            className="h-10 rounded border border-line-strong bg-surface-card px-2.5 text-[15px] text-ink"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-date-to"
            className="text-[14px] font-medium text-ink"
          >
            Date to
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => onChange({ ...filters, dateTo: e.target.value })}
            className="h-10 rounded border border-line-strong bg-surface-card px-2.5 text-[15px] text-ink"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-region"
            className="text-[14px] font-medium text-ink"
          >
            Region
          </label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => onChange({ ...filters, region: e.target.value })}
            className="h-10 rounded border border-line-strong bg-surface-card px-2.5 text-[15px] text-ink"
          >
            <option value="All">All</option>
            {regions.map((region) => (
              <option key={region} value={region}>
                {region}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-sector"
            className="text-[14px] font-medium text-ink"
          >
            Sector
          </label>
          <select
            id="filter-sector"
            value={filters.sector}
            onChange={(e) => onChange({ ...filters, sector: e.target.value })}
            className="h-10 rounded border border-line-strong bg-surface-card px-2.5 text-[15px] text-ink"
          >
            <option value="All">All</option>
            {sectors.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="filter-instrument"
            className="text-[14px] font-medium text-ink"
          >
            Instrument
          </label>
          <select
            id="filter-instrument"
            value={filters.instrument}
            onChange={(e) =>
              onChange({ ...filters, instrument: e.target.value })
            }
            className="h-10 rounded border border-line-strong bg-surface-card px-2.5 text-[15px] text-ink"
          >
            <option value="All">All</option>
            {instruments.map((instrument) => (
              <option key={instrument} value={instrument}>
                {instrument}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={onClear}
          className="h-10 px-2 text-[15px] font-medium text-accent hover:underline"
        >
          Clear filters
        </button>

        <p className="ml-auto hidden self-center text-[14px] font-medium text-ink-muted tabular-nums sm:block">
          {totalShown} {totalShown === 1 ? 'detection' : 'detections'} shown
        </p>
      </div>
    </section>
  );
}
