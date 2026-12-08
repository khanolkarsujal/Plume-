import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { canTransitionToValidation, type LifecycleRecord } from '@/lifecycle';

interface ValidationHandoffPanelProps {
    record: LifecycleRecord | null;
}

function getMissingValidationItems(record: LifecycleRecord | null): string[] {
    if (!record?.repair) {
        return [
            'Saved repair record (equipment, defect, technician, and action)',
            'Post-repair measurement value and status',
        ];
    }

    const missing: string[] = [];
    if (record.repair.actionTaken === 'deferred' && !record.repair.deferralReason) {
        missing.push('Documented deferral rationale');
    }
    if (!record.repair.postRepairEvidenceStatus) {
        missing.push('Post-repair measurement status');
    }
    return missing;
}

export function ValidationHandoffPanel({ record }: ValidationHandoffPanelProps) {
    const unlocked = canTransitionToValidation(record);
    const missingItems = unlocked ? [] : getMissingValidationItems(record);

    return (
        <Card
            aria-labelledby='validation-handoff-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3'>
                <h2
                    id='validation-handoff-heading'
                    className='text-sm font-semibold text-slate-900'
                >
                    03 — Validation handoff
                </h2>
                <Badge
                    variant='outline'
                    className={
                        unlocked
                            ? 'rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2 py-0.5 text-[11px] font-medium text-[#1E293B]'
                            : 'rounded-md border-[#D95F18]/25 bg-[#D95F18]/10 px-2 py-0.5 text-[11px] font-medium text-[#D95F18]'
                    }
                >
                    {unlocked ? 'Ready' : 'Locked'}
                </Badge>
            </div>

            {unlocked ? (
                <div className='space-y-3'>
                    <p className='text-xs leading-relaxed text-slate-600'>
                        Repair details and post-repair measurement status are recorded.
                        Proceed to Stage 04 to complete validation.
                    </p>
                    <Link
                        href='/validation'
                        className='inline-flex h-10 w-full items-center justify-center rounded-lg border border-solid border-[#A9CDBD] bg-[#DCEFE6] px-4 text-xs font-semibold text-[#1E293B] no-underline transition-colors hover:bg-[#CBE5D9]'
                    >
                        Proceed to Validation
                    </Link>
                </div>
            ) : (
                <div
                    role='status'
                    className='rounded-lg border border-solid border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950'
                >
                    <div className='flex items-start gap-2'>
                        <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700' />
                        <div className='space-y-1.5'>
                            <p className='font-semibold text-amber-950'>
                                Complete repair record to unlock Validation:
                            </p>
                            <ul className='m-0 list-disc space-y-0.5 pl-4 text-[11px] text-amber-900'>
                                {missingItems.map((item) => (
                                    <li key={item}>{item}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </Card>
    );
}
