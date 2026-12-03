import {
  Calculator,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  FlaskConical,
  Info,
  Lightbulb,
  TriangleAlert,
  User,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { formatUtcDateTime } from '../lib/format';
import type { EvidenceLabel } from '../lib/types';

export function MissingValue() {
  return (
    <span
      className="not-provided-text"
      title="The source did not provide this value"
      aria-label="Not provided. The source did not provide this value."
    >
      Not provided
    </span>
  );
}

export function SimulatedTag({ className = '' }: { className?: string }) {
  return (
    <span
      className={`simulated-hatch inline-flex items-center gap-1 rounded-sm border border-ink px-2 py-0.5 text-[13px] font-medium text-ink ${className}`}
    >
      <FlaskConical className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Simulated</span>
    </span>
  );
}

export function ModelEstimateTag({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border border-dashed border-line-strong bg-surface-soft px-2 py-0.5 text-[13px] font-medium text-ink ${className}`}
    >
      <Calculator className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Model estimate</span>
    </span>
  );
}

export function EvidenceBadge({
  label,
  className = '',
}: {
  label: EvidenceLabel;
  className?: string;
}) {
  const isWeakStanding = label === 'Hypothesis' || label === 'Unknown';
  const borderStyle = isWeakStanding ? 'border-dashed' : 'border-solid';

  let Icon = CircleHelp;
  switch (label) {
    case 'Verified fact':
      Icon = CircleCheck;
      break;
    case 'Expert opinion':
      Icon = User;
      break;
    case 'Reasonable inference':
      Icon = Lightbulb;
      break;
    case 'Hypothesis':
      Icon = FlaskConical;
      break;
    case 'Unknown':
      Icon = CircleHelp;
      break;
    default: {
      const exhaustive: never = label;
      return exhaustive;
    }
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border border-line-strong ${borderStyle} bg-surface-card px-2 py-0.5 text-[13px] font-medium text-ink ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SourceAttribution({
  dataSource,
  plumeId,
  fetchedAtUtc,
  className = '',
}: {
  dataSource: string;
  plumeId: string;
  fetchedAtUtc: string;
  className?: string;
}) {
  return (
    <p className={`font-mono text-[14px] text-ink-muted break-all ${className}`}>
      {dataSource}, plume ID {plumeId}, fetched {formatUtcDateTime(fetchedAtUtc)}
    </p>
  );
}

export function CardSourceFooter({
  dataSource,
  fetchedAtUtc,
}: {
  dataSource: string;
  fetchedAtUtc: string;
}) {
  return (
    <p className="mt-4 border-t border-line pt-3 text-[13px] text-ink-muted">
      Source: {dataSource}. Fetched{' '}
      <span className="font-mono">{formatUtcDateTime(fetchedAtUtc)}</span>.
    </p>
  );
}

interface NoticeProps {
  variant: 'info' | 'warning' | 'error';
  lead: string;
  children: ReactNode;
  className?: string;
}

export function Notice({
  variant,
  lead,
  children,
  className = '',
}: NoticeProps) {
  const styles = {
    info: 'bg-info-bg text-info-text border-info-line',
    warning: 'bg-warn-bg text-warn-text border-warn-line',
    error: 'bg-error-bg text-error-text border-error',
  }[variant];

  const Icon =
    variant === 'info'
      ? Info
      : variant === 'warning'
        ? TriangleAlert
        : CircleAlert;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'note'}
      className={`flex items-start gap-2.5 rounded border px-3 py-2.5 text-[14px] leading-snug ${styles} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{lead}</strong> {children}
      </p>
    </div>
  );
}
