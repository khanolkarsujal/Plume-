import { getStageStatusSentence } from '../lib/format';
import type { Detection } from '../lib/types';
import { STAGE_ORDER, STAGE_STYLES, StageGlyph } from '../ui/StageGlyph';

export function StageStepper({ detection }: { detection: Detection }) {
  const currentIndex = STAGE_ORDER.indexOf(detection.stage);
  const statusSentence = getStageStatusSentence(detection);

  return (
    <div className="mt-4 rounded-lg border border-line bg-surface-card p-5">
      <ol
        aria-label="Lifecycle stages"
        className="flex flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-2"
      >
        {STAGE_ORDER.map((stage, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;
          const styles = STAGE_STYLES[stage];

          return (
            <li
              key={stage}
              className="flex flex-1 items-center gap-2 min-w-[120px]"
            >
              <div
                aria-current={isCurrent ? 'step' : undefined}
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[14px] font-medium ${
                  isCompleted
                    ? `${styles.bgClass} border-transparent text-white`
                    : isCurrent
                      ? `${styles.badgeClass} ring-2 ring-offset-2 ring-ink`
                      : 'border-line-strong bg-surface-card text-ink-muted'
                }`}
              >
                <StageGlyph stage={stage} size={12} />
                <span className="hidden sm:inline">{stage}</span>
                <span className="sm:hidden">{styles.shortLabel}</span>
              </div>
              {index < STAGE_ORDER.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`hidden h-0.5 flex-1 sm:block ${
                    isCompleted ? 'bg-ink' : 'bg-line'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="text-[15px] font-medium text-ink">{statusSentence}</p>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[13px] font-medium ${
            detection.countsTowardImpact
              ? 'simulated-hatch border-ink text-ink'
              : 'border-line-strong bg-surface-soft text-ink'
          }`}
        >
          Counts toward impact estimate:{' '}
          <strong className="ml-1 font-semibold">
            {detection.countsTowardImpact ? 'Yes (simulated)' : 'No'}
          </strong>
        </span>
      </div>
    </div>
  );
}
