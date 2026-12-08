import { AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type {
    GroundComparisonResult,
    LifecycleRecord,
    OverallValidationEvaluation,
} from '@/lifecycle';
import styles from './ValidationSections.module.scss';

interface BeforeAfterEvidenceProps {
    record: LifecycleRecord;
    ground: GroundComparisonResult;
    evaluation: OverallValidationEvaluation;
}

function getVerdictBadgeClass(verdict: OverallValidationEvaluation['verdict']): string {
    switch (verdict) {
        case 'Verified':
            return 'rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B]';
        case 'Partly verified':
            return 'rounded-md border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-900';
        case 'Not verified':
            return 'rounded-md border-[#D95F18]/25 bg-[#D95F18]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D95F18]';
        default:
            return 'rounded-md border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700';
    }
}

export function BeforeAfterEvidence({
    record,
    ground,
    evaluation,
}: BeforeAfterEvidenceProps) {
    const beforeRate = record.indication?.emissionRateKgHr ?? null;
    const repair = record.repair;
    const postRepairValue =
        repair?.postRepairValue !== null && repair?.postRepairValue !== undefined
            ? repair.postRepairValue
            : null;
    const isPartlyVerified = evaluation.verdict === 'Partly verified';

    return (
        <Card
            aria-labelledby='before-after-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5'>
                <div>
                    <div className='text-[11px] font-semibold uppercase tracking-wider text-slate-500'>
                        Final stage / 04
                    </div>
                    <h1
                        id='before-after-heading'
                        className='mt-0.5 text-base font-semibold text-slate-900'
                    >
                        Validation &amp; reviewer sign-off
                    </h1>
                    <p className='mt-0.5 text-xs text-slate-500'>
                        Review post-repair evidence and record the final decision.
                    </p>
                </div>
                <Badge variant='outline' className={getVerdictBadgeClass(evaluation.verdict)}>
                    {evaluation.verdict}
                </Badge>
            </div>

            {/* Validation Outcome Centerpiece */}
            <div
                className={
                    isPartlyVerified
                        ? 'mb-5 rounded-lg border border-solid border-amber-200 bg-amber-50/60 p-4'
                        : 'mb-5 rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] p-4'
                }
            >
                <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                    Validation outcome
                </div>
                <div className='mt-1 text-xl font-bold tracking-tight text-slate-900'>
                    {evaluation.verdict}
                </div>
                <p className='mt-1 text-xs leading-relaxed text-slate-700'>
                    {evaluation.reasons.join(' ')}
                </p>
            </div>

            {/* Before / After Comparison */}
            <dl className={styles.beforeAfterGrid}>
                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Baseline indication
                    </dt>
                    <dd className='mt-1 flex items-baseline gap-1.5'>
                        <span className='text-xl font-bold tracking-tight text-slate-900 tabular-nums'>
                            {beforeRate !== null
                                ? beforeRate.toLocaleString(undefined, {
                                      maximumFractionDigits: 2,
                                  })
                                : 'Not provided'}
                        </span>
                        {beforeRate !== null && (
                            <span className='text-xs font-medium text-slate-500'>kg/hr</span>
                        )}
                    </dd>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Post-repair measurement
                    </dt>
                    <dd className='mt-1 flex items-baseline gap-1.5'>
                        <span className='text-xl font-bold tracking-tight text-slate-900 tabular-nums'>
                            {postRepairValue !== null
                                ? postRepairValue.toLocaleString(undefined, {
                                      maximumFractionDigits: 2,
                                  })
                                : 'Not provided'}
                        </span>
                        {postRepairValue !== null && repair?.postRepairUnit && (
                            <span className='text-xs font-medium text-slate-500'>
                                {repair.postRepairUnit}
                            </span>
                        )}
                    </dd>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Post-repair method
                    </dt>
                    <dd className='mt-1.5 text-xs font-semibold text-slate-900'>
                        {repair?.postRepairMethod ?? 'Not provided'}
                    </dd>
                    <div className='mt-0.5 text-[11px] text-slate-500'>Measurement</div>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Ground verdict
                    </dt>
                    <dd className='mt-1.5 text-xs font-semibold capitalize text-slate-900'>
                        {ground.groundVerdict.replace(/_/g, ' ')}
                    </dd>
                    <div className='mt-0.5 text-[11px] text-slate-500'>
                        Ground assessment
                    </div>
                </div>
            </dl>

            {ground.mismatchWarning && (
                <div
                    role='alert'
                    className='mt-4 flex items-start gap-2 rounded-lg border border-solid border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950'
                >
                    <AlertTriangle className='mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700' />
                    <span>{ground.mismatchWarning}</span>
                </div>
            )}
        </Card>
    );
}
