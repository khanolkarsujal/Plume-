import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { SatelliteEvidenceRecord, SourceStatus } from '@/lifecycle';

interface SatelliteFollowUpStatusProps {
    observations: SatelliteEvidenceRecord[];
    cutoffDateUtc: string | null;
}

function getStatusMeta(status: SourceStatus): {
    label: string;
    availabilityText: string;
    badgeClass: string;
    dotClass: string;
} {
    switch (status) {
        case 'detected':
            return {
                label: 'Available',
                availabilityText: 'Available evidence (post-repair signal)',
                badgeClass:
                    'border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]',
                dotClass: 'bg-[#D95F18]',
            };
        case 'no_detection':
            return {
                label: 'Available',
                availabilityText: 'Available evidence (no plume observed)',
                badgeClass:
                    'border-[#A9CDBD] bg-[#DCEFE6] text-[#1E293B]',
                dotClass: 'bg-[#2E7D5B]',
            };
        case 'source_failure':
            return {
                label: 'Unavailable',
                availabilityText: 'Pending / source check failed',
                badgeClass:
                    'border-amber-200 bg-amber-50 text-amber-900',
                dotClass: 'bg-amber-600',
            };
        case 'no_usable_data':
        default:
            return {
                label: 'Unavailable',
                availabilityText: 'No usable data',
                badgeClass:
                    'border-[#D95F18]/25 bg-[#D95F18]/10 text-[#D95F18]',
                dotClass: 'bg-slate-400',
            };
    }
}

export function SatelliteFollowUpStatus({
    observations,
    cutoffDateUtc,
}: SatelliteFollowUpStatusProps) {
    return (
        <Card
            aria-labelledby='sat-followup-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 border-b border-slate-100 pb-3.5'>
                <h2
                    id='sat-followup-heading'
                    className='text-sm font-semibold text-slate-900'
                >
                    01 — Satellite follow-up
                </h2>
                <p className='mt-0.5 text-xs text-slate-500'>
                    Post-repair observation availability across external archives.
                </p>
            </div>

            <div className='space-y-2.5'>
                {observations.map((obs) => {
                    const meta = getStatusMeta(obs.status);
                    return (
                        <div
                            key={obs.source}
                            className='rounded-lg border border-solid border-slate-200 bg-white px-4 py-3'
                        >
                            <div className='flex items-center justify-between gap-2'>
                                <div className='flex items-center gap-2'>
                                    <span
                                        aria-hidden='true'
                                        className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`}
                                    />
                                    <span className='text-xs font-semibold text-slate-900'>
                                        {obs.source}
                                    </span>
                                </div>
                                <Badge
                                    variant='outline'
                                    className={`rounded-md px-2 py-0.5 text-[10px] font-medium ${meta.badgeClass}`}
                                >
                                    {meta.label}
                                </Badge>
                            </div>
                            <div className='mt-1.5 text-[11px] font-medium text-slate-800'>
                                {meta.availabilityText}
                            </div>
                            {obs.reason && (
                                <p className='mt-0.5 text-[11px] leading-snug text-slate-500'>
                                    {obs.reason}
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>

            <div className='mt-4 rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600'>
                <strong className='font-semibold text-slate-800'>
                    Strict cutoff date:
                </strong>{' '}
                <span className='tabular-nums'>{cutoffDateUtc ?? 'Not provided'}</span>{' '}
                (only observations acquired strictly after this date are eligible).
            </div>
        </Card>
    );
}
