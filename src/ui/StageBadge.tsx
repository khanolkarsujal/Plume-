import type { Stage } from '../lib/types';
import { STAGE_STYLES, StageGlyph } from './StageGlyph';

interface StageBadgeProps {
  stage: Stage;
  className?: string;
}

export function StageBadge({ stage, className = '' }: StageBadgeProps) {
  const style = STAGE_STYLES[stage];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[13px] font-semibold leading-5 ${style.badgeClass} ${className}`}
    >
      <StageGlyph stage={stage} size={11} />
      <span>{stage}</span>
    </span>
  );
}
