import { ArrowDown, ArrowRight, RefreshCw } from 'lucide-react';
import { formatNumber } from '../lib/format';
import type { RecommendationAction, TriageResult } from '../lib/types';
import { ModelEstimateTag, Notice } from '../ui/Provenance';

interface RecommendationPanelProps {
  triage: TriageResult | null;
  error: string | null;
  announcement: string;
  onRetry: () => void;
}

function RecommendationBanner({ action }: { action: RecommendationAction }) {
  if (action === 'Investigate now') {
    return (
      <div className="inline-flex items-center gap-2 rounded bg-ink px-4 py-2.5 text-[18px] font-bold text-white">
        <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>Investigate now</span>
      </div>
    );
  }
  if (action === 'Re-survey first') {
    return (
      <div className="inline-flex items-center gap-2 rounded border-2 border-ink bg-surface-card px-4 py-2 text-[18px] font-bold text-ink">
        <RefreshCw className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>Re-survey first</span>
      </div>
    );
  }
  return (
    <div className="inline-flex items-center gap-2 rounded border border-line-strong bg-surface-card px-4 py-2 text-[18px] font-bold text-ink">
      <ArrowDown className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span>Deprioritize</span>
    </div>
  );
}

export function RecommendationPanel({
  triage,
  error,
  announcement,
  onRetry,
}: RecommendationPanelProps) {
  return (
    <section
      aria-labelledby="recommendation-heading"
      className="model-estimate-surface rounded-lg p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="recommendation-heading"
          className="text-[20px] font-semibold text-ink"
        >
          Recommendation
        </h2>
        <ModelEstimateTag />
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {error ? (
        <div className="mt-4">
          <Notice variant="error" lead="Recommendation unavailable.">
            {error}
          </Notice>
          <button
            type="button"
            onClick={onRetry}
            className="mt-3 inline-flex h-10 items-center rounded border border-line-strong bg-surface-card px-4 text-[15px] font-medium text-ink hover:bg-surface-soft"
          >
            Try again
          </button>
        </div>
      ) : !triage ? (
        <div className="mt-4 h-40 animate-pulse rounded bg-surface-soft-hover" />
      ) : (
        <div className="mt-4 space-y-4">
          <RecommendationBanner action={triage.recommendation} />

          <div>
            <h3 className="text-[16px] font-semibold text-ink">Inputs used</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] text-ink">
              {triage.inputsUsed.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[16px] font-semibold text-ink">
              Rules that fired
            </h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] text-ink">
              {triage.rulesFired.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[16px] font-semibold text-ink">Unknowns</h3>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14px] text-ink">
              {triage.unknowns.map((unknown) => (
                <li key={unknown}>{unknown}</li>
              ))}
            </ul>
          </div>

          <div className="border-t border-line-strong/40 pt-3">
            <p className="text-[15px] font-semibold text-ink tabular-nums">
              Expected value of one visit:{' '}
              <span className="font-mono">
                {formatNumber(triage.expectedValue)} $
              </span>
            </p>
            <p className="mt-1 font-mono text-[13px] text-ink-muted">
              = {triage.expectedValueFormula}
            </p>
          </div>

          <p className="text-[13px] font-medium text-ink-muted">
            This is a model estimate, not a measured result.
          </p>
        </div>
      )}
    </section>
  );
}
