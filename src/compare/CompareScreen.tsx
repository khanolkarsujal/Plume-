import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { fetchCompare, saveAssumptions } from '../lib/api';
import { formatNumber } from '../lib/format';
import type { AssumptionKey, CompareResponse } from '../lib/types';
import { useUiState } from '../lib/uiState';
import { Layout } from '../ui/Layout';
import {
  EvidenceBadge,
  ModelEstimateTag,
  Notice,
  SimulatedTag,
} from '../ui/Provenance';

export function CompareScreen() {
  const { showToast } = useUiState();
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [inputError, setInputError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');

  const loadCompare = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchCompare();
      setData(res);
      const nextDrafts: Record<string, string> = {};
      res.assumptions.forEach((a) => {
        nextDrafts[a.key] = String(a.value);
      });
      setDrafts(nextDrafts);
    } catch {
      setError("We couldn't reach the Plume server. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCompare();
  }, [loadCompare]);

  const handleRecalculate = async (e: FormEvent) => {
    e.preventDefault();
    if (!data) return;

    const updates: Array<{ key: AssumptionKey; value: number }> = [];
    for (const a of data.assumptions) {
      const raw = drafts[a.key] ?? '';
      const num = Number(raw);
      if (raw.trim() === '' || Number.isNaN(num) || num < 0) {
        setInputError(`Enter a valid non-negative number for ${a.label}.`);
        return;
      }
      if (a.unit === '%' && num > 100) {
        setInputError('Chance still active must be between 0 and 100%.');
        return;
      }
      updates.push({ key: a.key, value: num });
    }

    setInputError(null);
    const updatedAssumptions = await saveAssumptions(updates);
    const next = await fetchCompare(updatedAssumptions);
    setData(next);
    setAnnouncement(
      `Comparison updated. Plume's order shows ${next.after.visits} visits at ${formatNumber(next.after.totalSimulatedCost)} $.`,
    );
    showToast('Assumptions updated');
  };

  return (
    <Layout maxWidthClass="max-w-[1200px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[28px] font-bold leading-tight text-ink">
          Before and after
        </h1>
        <ModelEstimateTag />
      </div>
      <p className="mt-1 text-[16px] text-ink-muted">
        The same {data?.detectionCount ?? 10} public detections, handled two
        ways. Field results are simulated.
      </p>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {error ? (
        <Notice variant="error" lead="Unable to load comparison." className="mt-6">
          {error}
        </Notice>
      ) : loading || !data ? (
        <div className="mt-6 space-y-4">
          <div className="h-28 animate-pulse rounded-lg border border-line bg-surface-soft" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-48 animate-pulse rounded-lg border border-line bg-surface-soft" />
            <div className="h-48 animate-pulse rounded-lg border border-line bg-surface-soft" />
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {data.detectionCount < data.plannedCount && (
            <Notice variant="warning" lead="Smaller comparison set.">
              Only {data.detectionCount} detections are available, so this
              comparison is smaller than planned.
            </Notice>
          )}

          {/* Assumptions used strip */}
          <section
            aria-labelledby="compare-assumptions-heading"
            className="rounded-lg border border-line bg-surface-card p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="compare-assumptions-heading"
                className="text-[18px] font-semibold text-ink"
              >
                Assumptions used
              </h2>
              <Link
                to="/assumptions"
                className="text-[15px] font-medium text-accent hover:underline"
              >
                Edit assumptions
              </Link>
            </div>

            <form
              onSubmit={(e) => void handleRecalculate(e)}
              className="mt-4 flex flex-wrap items-end gap-4"
            >
              {data.assumptions.map((a) => {
                const inputId = `compare-assumption-${a.key}`;
                return (
                  <div key={a.key} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={inputId}
                        className="text-[14px] font-medium text-ink"
                      >
                        {a.label}
                      </label>
                      <EvidenceBadge label={a.evidenceLabel} />
                    </div>
                    <div className="relative flex w-40 items-center">
                      <input
                        id={inputId}
                        type="number"
                        step="any"
                        value={drafts[a.key] ?? ''}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [a.key]: e.target.value,
                          }))
                        }
                        className="h-10 w-full rounded border border-line-strong bg-surface-card pl-3 pr-9 font-mono text-[15px] text-ink tabular-nums"
                      />
                      <span className="pointer-events-none absolute right-3 text-[14px] text-ink-muted">
                        {a.unit}
                      </span>
                    </div>
                  </div>
                );
              })}

              <button
                type="submit"
                className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft"
              >
                Recalculate
              </button>
            </form>

            {inputError && (
              <p role="alert" className="mt-2 text-[14px] text-error-text">
                {inputError}
              </p>
            )}
          </section>

          {/* Two result cards side by side */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section
              aria-labelledby="before-heading"
              className="model-estimate-surface rounded-lg p-5"
            >
              <h2 id="before-heading" className="text-[20px] font-semibold text-ink">
                Before: arrival order
              </h2>
              <p className="mt-1 text-[14px] text-ink-muted">
                Investigate every detection in the order it arrives.
              </p>

              <dl className="mt-4 space-y-2.5 text-[15px]">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Visits</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {data.before.visits}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Total simulated cost</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {formatNumber(data.before.totalSimulatedCost)} $
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Active emissions found</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {data.before.activeEmissionsFound}
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <dt className="text-ink-muted">Cost per active emission</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {formatNumber(data.before.costPerActiveEmission)} $
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <ModelEstimateTag />
                <SimulatedTag />
              </div>
            </section>

            <section
              aria-labelledby="after-heading"
              className="model-estimate-surface rounded-lg p-5"
            >
              <h2 id="after-heading" className="text-[20px] font-semibold text-ink">
                After: Plume&apos;s order
              </h2>
              <p className="mt-1 text-[14px] text-ink-muted">
                Same detections, in Plume&apos;s order, skipping or deferring
                those flagged unlikely to still be active.
              </p>

              <dl className="mt-4 space-y-2.5 text-[15px]">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Visits</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {data.after.visits}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Total simulated cost</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {formatNumber(data.after.totalSimulatedCost)} $
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <dt className="text-ink-muted">Active emissions found</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {data.after.activeEmissionsFound}
                  </dd>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <dt className="text-ink-muted">Cost per active emission</dt>
                  <dd className="font-mono font-semibold text-ink tabular-nums">
                    {formatNumber(data.after.costPerActiveEmission)} $
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <ModelEstimateTag />
                <SimulatedTag />
              </div>
            </section>
          </div>

          {/* Comparison table */}
          <section
            aria-labelledby="compare-table-heading"
            className="rounded-lg border border-line bg-surface-card p-5"
          >
            <h2
              id="compare-table-heading"
              className="text-[20px] font-semibold text-ink"
            >
              The same detections in both runs
            </h2>

            {/* Desktop table */}
            <div className="mt-4 hidden overflow-x-auto sm:block">
              <table className="w-full border-collapse text-left text-[15px]">
                <thead className="bg-surface-soft text-[14px] font-semibold text-ink">
                  <tr>
                    <th scope="col" className="border-b border-line px-3 py-2.5">
                      Arrival
                    </th>
                    <th scope="col" className="border-b border-line px-3 py-2.5">
                      Plume ID
                    </th>
                    <th scope="col" className="border-b border-line px-3 py-2.5">
                      Plume&apos;s order
                    </th>
                    <th scope="col" className="border-b border-line px-3 py-2.5">
                      Recommendation
                    </th>
                    <th scope="col" className="border-b border-line px-3 py-2.5">
                      Delay (simulated)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.rows.map((row) => (
                    <tr key={row.plumeId} className="hover:bg-surface-soft">
                      <td className="px-3 py-2.5 font-mono tabular-nums">
                        {row.arrivalOrder}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        <Link
                          to={`/detection/${encodeURIComponent(row.plumeId)}`}
                          className="text-accent hover:underline"
                        >
                          {row.plumeId}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums">
                        {row.plumesOrder ?? '(deferred)'}
                      </td>
                      <td className="px-3 py-2.5 text-ink">
                        {row.recommendation}
                      </td>
                      <td className="px-3 py-2.5 font-mono tabular-nums">
                        {row.delayDaysSimulated} days
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone stacked cards */}
            <ul className="mt-4 space-y-3 sm:hidden">
              {data.rows.map((row) => (
                <li
                  key={row.plumeId}
                  className="rounded border border-line p-3 text-[14px]"
                >
                  <p className="text-ink-muted">
                    Arrival {row.arrivalOrder} &middot; Plume&apos;s order{' '}
                    {row.plumesOrder ?? '(deferred)'}
                  </p>
                  <Link
                    to={`/detection/${encodeURIComponent(row.plumeId)}`}
                    className="mt-1 block font-mono font-medium text-accent hover:underline break-all"
                  >
                    {row.plumeId}
                  </Link>
                  <p className="mt-1 text-ink">
                    {row.recommendation} &middot; Delay {row.delayDaysSimulated}{' '}
                    days (sim.)
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* How to read this */}
          <section
            aria-labelledby="how-to-read-heading"
            className="rounded-lg border border-line bg-surface-card p-5"
          >
            <h2
              id="how-to-read-heading"
              className="text-[18px] font-semibold text-ink"
            >
              How to read this
            </h2>
            <p className="mt-2 text-[15px] text-ink-muted">
              This compares decision order, not real methane. Numbers come from
              the stated assumptions and simulated field results. Change an
              assumption and the numbers change. No tonnes avoided are claimed.
            </p>
          </section>
        </div>
      )}
    </Layout>
  );
}
