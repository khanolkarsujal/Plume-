import type { Stage } from '../lib/types';

export const STAGE_ORDER: Stage[] = [
  'Indication',
  'Confirmation',
  'Repair',
  'Validation',
];

export const STAGE_STYLES: Record<
  Stage,
  {
    badgeClass: string;
    textClass: string;
    borderClass: string;
    bgClass: string;
    shortLabel: string;
  }
> = {
  Indication: {
    badgeClass:
      'bg-stage-indication-tint text-stage-indication border-stage-indication',
    textClass: 'text-stage-indication',
    borderClass: 'border-stage-indication',
    bgClass: 'bg-stage-indication',
    shortLabel: 'Indication',
  },
  Confirmation: {
    badgeClass:
      'bg-stage-confirmation-tint text-stage-confirmation border-stage-confirmation',
    textClass: 'text-stage-confirmation',
    borderClass: 'border-stage-confirmation',
    bgClass: 'bg-stage-confirmation',
    shortLabel: 'Confirm.',
  },
  Repair: {
    badgeClass: 'bg-stage-repair-tint text-stage-repair border-stage-repair',
    textClass: 'text-stage-repair',
    borderClass: 'border-stage-repair',
    bgClass: 'bg-stage-repair',
    shortLabel: 'Repair',
  },
  Validation: {
    badgeClass:
      'bg-stage-validation-tint text-stage-validation border-stage-validation',
    textClass: 'text-stage-validation',
    borderClass: 'border-stage-validation',
    bgClass: 'bg-stage-validation',
    shortLabel: 'Valid.',
  },
};

interface StageGlyphProps {
  stage: Stage;
  size?: number;
  className?: string;
}

export function StageGlyph({
  stage,
  size = 12,
  className = '',
}: StageGlyphProps) {
  switch (stage) {
    case 'Indication':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <circle cx="8" cy="8" r="6" fill="currentColor" />
        </svg>
      );
    case 'Confirmation':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <polygon points="8,1 15,8 8,15 1,8" fill="currentColor" />
        </svg>
      );
    case 'Repair':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <rect x="2.5" y="2.5" width="11" height="11" fill="currentColor" />
        </svg>
      );
    case 'Validation':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`shrink-0 ${className}`}
        >
          <polygon points="8,1.5 14.5,14 1.5,14" fill="currentColor" />
        </svg>
      );
    default: {
      const exhaustiveCheck: never = stage;
      return exhaustiveCheck;
    }
  }
}
