import { Clock } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { addDaysToUtcDate, formatUtcDate } from '../lib/format';
import { SimulatedTag } from '../ui/Provenance';

interface NotificationDelayCardProps {
  observedAtUtc: string;
  delayDays: number;
  saving: boolean;
  onSave: (delayDays: number) => Promise<void>;
}

export function NotificationDelayCard({
  observedAtUtc,
  delayDays,
  saving,
  onSave,
}: NotificationDelayCardProps) {
  const [inputValue, setInputValue] = useState(String(delayDays));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setInputValue(String(delayDays));
  }, [delayDays]);

  const parsed = Number(inputValue);
  const validDays =
    inputValue.trim() !== '' && !Number.isNaN(parsed) && parsed >= 0 && parsed <= 365;

  const previewDays = validDays ? Math.round(parsed) : delayDays;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validDays) {
      setError('Enter a whole number of days from 0 to 365.');
      return;
    }
    setError(null);
    await onSave(Math.round(parsed));
  };

  const handleReset = async () => {
    setError(null);
    setInputValue('14');
    await onSave(14);
  };

  return (
    <section
      aria-labelledby="notification-delay-heading"
      className="overflow-hidden rounded-lg border border-line bg-surface-card"
    >
      <div className="simulated-hatch flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <h2
          id="notification-delay-heading"
          className="text-[20px] font-semibold text-ink"
        >
          Notification delay
        </h2>
        <SimulatedTag />
      </div>

      <form onSubmit={handleSubmit} className="p-5">
        <label
          htmlFor="notification-delay-input"
          className="block text-[15px] font-medium text-ink"
        >
          Delay between observation and notification
        </label>

        <div className="mt-2 flex items-center gap-2">
          <div className="relative flex w-40 items-center">
            <input
              id="notification-delay-input"
              type="number"
              min={0}
              max={365}
              step={1}
              value={inputValue}
              aria-describedby="delay-unit delay-helper"
              aria-invalid={error ? 'true' : undefined}
              onChange={(e) => setInputValue(e.target.value)}
              className={`h-10 w-full rounded border bg-surface-card pl-3 pr-14 font-mono text-[15px] text-ink tabular-nums ${
                error ? 'border-error' : 'border-line-strong'
              }`}
            />
            <span
              id="delay-unit"
              className="pointer-events-none absolute right-3 text-[14px] text-ink-muted"
            >
              days
            </span>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-1.5 text-[14px] text-error-text">
            {error}
          </p>
        )}

        <p className="mt-3 font-mono text-[14px] text-ink">
          Observed {formatUtcDate(observedAtUtc)} &rarr; Notified (simulated){' '}
          {addDaysToUtcDate(observedAtUtc, previewDays)}
        </p>

        <div
          id="delay-helper"
          className="mt-3 flex items-start gap-2 rounded border border-info-line bg-info-bg p-3 text-[14px] text-info-text"
        >
          <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Public data is released about 30 days after observation. This
            setting simulates when an operator would have been told.
          </p>
        </div>

        <div className="no-print mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft disabled:cursor-not-allowed disabled:bg-surface-pressed disabled:text-ink-muted"
          >
            {saving ? 'Saving...' : 'Save delay'}
          </button>
          <button
            type="button"
            onClick={() => void handleReset()}
            disabled={saving}
            className="h-10 px-2 text-[15px] font-medium text-accent hover:underline"
          >
            Reset to default
          </button>
        </div>
      </form>
    </section>
  );
}
