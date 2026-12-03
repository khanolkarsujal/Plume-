import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDetections } from '../lib/api';
import type { Detection } from '../lib/types';
import { useUiState } from '../lib/uiState';
import { Layout } from '../ui/Layout';
import { Notice } from '../ui/Provenance';
import { DetectionList } from './DetectionList';
import { DetectionMap } from './DetectionMap';
import { FilterBar } from './FilterBar';

export function MapScreen() {
  const navigate = useNavigate();
  const {
    filters,
    setFilters,
    clearFilters,
    hoveredDetectionId,
    setHoveredDetectionId,
    dataStatus,
  } = useUiState();

  const [allDetections, setAllDetections] = useState<Detection[]>([]);
  const [filteredDetections, setFilteredDetections] = useState<Detection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [all, filtered] = await Promise.all([
        fetchDetections(),
        fetchDetections(filters),
      ]);
      setAllDetections(all);
      setFilteredDetections(filtered);
    } catch {
      setError(
        "We couldn't load public detections. Check your connection, or try again later.",
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filterOptions = useMemo(() => {
    const regions = Array.from(
      new Set(allDetections.map((d) => d.region ?? 'Not provided')),
    ).sort();
    const sectors = Array.from(
      new Set(allDetections.map((d) => d.sector ?? 'Not provided')),
    ).sort();
    const instruments = Array.from(
      new Set(allDetections.map((d) => d.instrument)),
    ).sort();
    return { regions, sectors, instruments };
  }, [allDetections]);

  const handleSelectDetection = useCallback(
    (id: string) => {
      navigate(`/detection/${encodeURIComponent(id)}`);
    },
    [navigate],
  );

  return (
    <Layout maxWidthClass="max-w-[1440px]">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[28px] font-bold leading-tight text-ink">
          Detections
        </h1>
        <p className="text-[14px] text-ink-muted">
          Locations are approximate and do not identify the exact leaking component.
        </p>
      </div>

      <FilterBar
        filters={filters}
        regions={filterOptions.regions}
        sectors={filterOptions.sectors}
        instruments={filterOptions.instruments}
        totalShown={filteredDetections.length}
        onChange={setFilters}
        onClear={clearFilters}
      />

      {error ? (
        <div className="rounded-lg border border-line bg-surface-card p-6">
          <Notice variant="error" lead="Unable to load detections.">
            {error}
          </Notice>
          <button
            type="button"
            onClick={() => void loadData()}
            className="mt-4 inline-flex h-10 items-center rounded bg-ink px-4 text-[16px] font-medium text-white hover:bg-ink-hover"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.85fr_1fr]">
          <DetectionMap
            detections={filteredDetections}
            hoveredId={hoveredDetectionId}
            onHoverChange={setHoveredDetectionId}
            onSelect={handleSelectDetection}
            loading={loading}
          />
          <DetectionList
            detections={filteredDetections}
            loading={loading}
            isSnapshot={dataStatus.isSnapshot}
            sortBy={filters.sortBy}
            onSortChange={(sortBy) => setFilters({ ...filters, sortBy })}
            onHoverChange={setHoveredDetectionId}
            onClearFilters={clearFilters}
          />
        </div>
      )}
    </Layout>
  );
}
