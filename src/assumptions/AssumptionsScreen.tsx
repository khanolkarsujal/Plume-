import { useEffect, useState, type FormEvent } from 'react';
import { fetchAssumptions, resetAssumptions, saveAssumptions } from '../lib/api';
import type { Assumption, AssumptionKey, EvidenceLabel } from '../lib/types';
import { useUiState } from '../lib/uiState';
import { Layout } from '../ui/Layout';
import { EvidenceBadge } from '../ui/Provenance';

const EVIDENCE_LEGEND: Array<{ label: EvidenceLabel; description: string }> = [
  {
    label: 'Verified fact',
    description: 'Checked against its original source.',
  },
  {
    label: 'Expert opinion',
    description: 'Stated by an expert. Not independently checked.',
  },
  {
    label: 'Reasonable inference',
    description: 'Drawn from evidence by the team.',
  },
  {
    label: 'Hypothesis',
    description: 'A starting guess. No source attached yet.',
  },
  {
    label: 'Unknown',
    description: 'Not known. Not yet researched.',
  },
];

export function AssumptionsScreen() {
  const { showToast } = useUiState();
  const [assumptions, setAssumptions] = useState<Assumption[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchAssumptions().then((list) => {
      setAssumptions(list);
      const next: Record<string, string> = {};
      list.forEach((a) => {
        next[a.key] = String(a.value);
      });
      setDrafts(next);
    });
  }, []);

  const validate = (): Array<{ key: AssumptionKey; value: number }> | null => {
    const nextErrors: Record<string, string> = {};
    const updates: Array<{ key: AssumptionKey; value: number }> = [];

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
        updates.push({ key: a.key, value: num });
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0 ? updates : null;
  };

  const hasErrors = assumptions.some((a) => {
    const raw = drafts[a.key] ?? '';
    const num = Number(raw);
    if (raw.trim() === '' || Number.isNaN(num) || num < 0) return true;
    if (a.unit === '%' && num > 100) return true;
    return false;
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const valid = validate();
    if (!valid) return;
    setSaving(true);
    try {
      const updated = await saveAssumptions(valid);
      setAssumptions(updated);
      showToast('Assumptions updated');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const defaults = await resetAssumptions();
      setAssumptions(defaults);
      const next: Record<string, string> = {};
      defaults.forEach((a) => {
        next[a.key] = String(a.value);
      });
      setDrafts(next);
      setErrors({});
      showToast('Assumptions updated');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout maxWidthClass="max-w-[960px]">
      <h1 className="text-[28px] font-bold leading-tight text-ink">
        Assumptions
      </h1>
      <p className="mt-1 text-[16px] text-ink-muted">
        These values drive the recommendation and the before-and-after
        comparison. They are hypotheses until a source is attached.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-6">
        {/* Desktop table */}
        <div className="hidden overflow-x-auto rounded-lg border border-line bg-surface-card sm:block">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead className="bg-surface-soft text-[14px] font-semibold text-ink">
              <tr>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Assumption
                </th>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Value
                </th>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Unit
                </th>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Evidence label
                </th>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Source
                </th>
                <th scope="col" className="border-b border-line px-4 py-3">
                  Set by
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {assumptions.map((a) => {
                const inputId = `assumption-${a.key}`;
                const unitId = `${inputId}-unit`;
                const errorId = `${inputId}-error`;
                const err = errors[a.key];

                return (
                  <tr key={a.key}>
                    <td className="px-4 py-3 font-medium text-ink">
                      <label htmlFor={inputId}>{a.label}</label>
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative flex w-36 items-center">
                        <input
                          id={inputId}
                          type="number"
                          step="any"
                          value={drafts[a.key] ?? ''}
                          aria-describedby={err ? `${unitId} ${errorId}` : unitId}
                          aria-invalid={err ? 'true' : undefined}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [a.key]: e.target.value,
                            }))
                          }
                          className={`h-10 w-full rounded border bg-surface-card pl-3 pr-8 font-mono text-[15px] text-ink tabular-nums ${
                            err ? 'border-error' : 'border-line-strong'
                          }`}
                        />
                        <span
                          id={unitId}
                          className="pointer-events-none absolute right-2.5 text-[14px] text-ink-muted"
                        >
                          {a.unit}
                        </span>
                      </div>
                      {err && (
                        <p
                          id={errorId}
                          role="alert"
                          className="mt-1 text-[13px] text-error-text"
                        >
                          {err}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-ink-muted">
                      {a.unit}
                    </td>
                    <td className="px-4 py-3">
                      <EvidenceBadge label={a.evidenceLabel} />
                    </td>
                    <td className="px-4 py-3 text-ink-muted">
                      {a.sourceRef ?? 'None attached'}
                    </td>
                    <td className="px-4 py-3 text-ink">{a.setBy}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Phone stacked cards */}
        <div className="space-y-4 sm:hidden">
          {assumptions.map((a) => {
            const inputId = `mobile-assumption-${a.key}`;
            const err = errors[a.key];
            return (
              <div
                key={a.key}
                className="rounded-lg border border-line bg-surface-card p-4 space-y-2"
              >
                <label
                  htmlFor={inputId}
                  className="block text-[15px] font-medium text-ink"
                >
                  {a.label}
                </label>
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
                    className="h-10 w-full rounded border border-line-strong bg-surface-card pl-3 pr-8 font-mono text-[15px] text-ink tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-2.5 text-[14px] text-ink-muted">
                    {a.unit}
                  </span>
                </div>
                {err && (
                  <p role="alert" className="text-[13px] text-error-text">
                    {err}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <EvidenceBadge label={a.evidenceLabel} />
                  <span className="text-[13px] text-ink-muted">
                    {a.sourceRef ?? 'None attached'} &middot; {a.setBy}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving || hasErrors}
            className="inline-flex h-10 items-center rounded bg-ink px-4 text-[16px] font-medium text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
          >
            {saving ? 'Saving...' : 'Save assumptions'}
          </button>

          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={saving}
            className="h-10 px-2 text-[15px] font-medium text-accent hover:underline"
          >
            Reset to default
          </button>

          {hasErrors && (
            <span className="text-[14px] text-error-text">
              Fix invalid numbers before saving.
            </span>
          )}
        </div>
      </form>

      <section
        aria-labelledby="evidence-labels-heading"
        className="mt-8 rounded-lg border border-line bg-surface-card p-5"
      >
        <h2
          id="evidence-labels-heading"
          className="text-[18px] font-semibold text-ink"
        >
          Evidence labels
        </h2>
        <ul className="mt-3 space-y-2.5 text-[15px]">
          {EVIDENCE_LEGEND.map((item) => (
            <li
              key={item.label}
              className="flex flex-wrap items-center gap-3"
            >
              <EvidenceBadge label={item.label} />
              <span className="text-ink-muted">{item.description}</span>
            </li>
          ))}
        </ul>
      </section>
    </Layout>
  );
}
