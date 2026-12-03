import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import type { Assumption, AssumptionKey } from '../lib/types';
import { EvidenceBadge } from '../ui/Provenance';

interface AssumptionsInUseCardProps {
  assumptions: Assumption[];
  saving: boolean;
  onRecalculate: (
    updates: Array<{ key: AssumptionKey; value: number }>,
  ) => Promise<void>;
  onReset: () => Promise<void>;
}

export function AssumptionsInUseCard({
  assumptions,
  saving,
  onRecalculate,
  onReset,
}: AssumptionsInUseCardProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const next: Record<string, string> = {};
    assumptions.forEach((a) => {
      next[a.key] = String(a.value);
    });
    setDrafts(next);
    setErrors({});
  }, [assumptions]);

  const validateAll = (): Array<{ key: AssumptionKey; value: number }> | null => {
    const nextErrors: Record<string, string> = {};
    const parsed: Array<{ key: AssumptionKey; value: number }> = [];

    assumptions.forEach((a) => {
      const raw = drafts[a.key] ?? '';
      const num = Number(raw);
      if (raw.trim() === '' || Number.isNaN(num)) {
        nextErrors[a.key] = 'Enter a valid number.';
      } else if (a.unit === '%' && (num < 0 || num > 100)) {
        nextErrors[a.key] = 'Enter a percentage from 0 to 100.';
      } else if (num < 0) {
        nextErrors[a.key] = 'Enter 0 or a positive number.';
      } else {
        parsed.push({ key: a.key, value: num });
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0 ? parsed : null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const valid = validateAll();
    if (!valid) return;
    await onRecalculate(valid);
  };

  return (
    <section
      aria-labelledby="assumptions-in-use-heading"
      className="rounded-lg border border-line bg-surface-card p-5"
    >
      <h2
        id="assumptions-in-use-heading"
        className="text-[20px] font-semibold text-ink"
      >
        Assumptions in use
      </h2>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        {assumptions.map((assumption) => {
          const fieldId = `inline-assumption-${assumption.key}`;
          const unitId = `${fieldId}-unit`;
          const errorId = `${fieldId}-error`;
          const err = errors[assumption.key];

          return (
            <div key={assumption.key} className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor={fieldId}
                  className="text-[15px] font-medium text-ink"
                >
                  {assumption.label}
                </label>
                <EvidenceBadge label={assumption.evidenceLabel} />
              </div>

              <div className="relative flex w-full max-w-[200px] items-center">
                <input
                  id={fieldId}
                  type="number"
                  step="any"
                  value={drafts[assumption.key] ?? ''}
                  aria-describedby={err ? `${unitId} ${errorId}` : unitId}
                  aria-invalid={err ? 'true' : undefined}
                  onChange={(e) =>
                    setDrafts((prev) => ({
                      ...prev,
                      [assumption.key]: e.target.value,
                    }))
                  }
                  className={`h-10 w-full rounded border bg-surface-card pl-3 pr-10 font-mono text-[15px] text-ink tabular-nums ${
                    err ? 'border-error' : 'border-line-strong'
                  }`}
                />
                <span
                  id={unitId}
                  className="pointer-events-none absolute right-3 text-[14px] text-ink-muted"
                >
                  {assumption.unit}
                </span>
              </div>

              {err && (
                <p id={errorId} role="alert" className="text-[14px] text-error-text">
                  {err}
                </p>
              )}
            </div>
          );
        })}

        <div className="no-print flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
          >
            {saving ? 'Recalculating...' : 'Recalculate'}
          </button>

          <Link
            to="/assumptions"
            className="text-[15px] font-medium text-accent hover:underline"
          >
            Edit all assumptions
          </Link>

          <button
            type="button"
            onClick={() => void onReset()}
            disabled={saving}
            className="text-[15px] font-medium text-accent hover:underline"
          >
            Reset to default
          </button>
        </div>

        <p className="text-[13px] text-ink-muted">
          {assumptions.every((a) => a.sourceRef === null)
            ? 'Hypothesis, source not attached.'
            : 'Assumptions carry attached sources where shown.'}
        </p>
      </form>
    </section>
  );
}
