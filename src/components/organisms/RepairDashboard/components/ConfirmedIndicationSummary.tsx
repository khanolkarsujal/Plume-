import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { LifecycleRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface ConfirmedIndicationSummaryProps {
    record: LifecycleRecord;
}

export function ConfirmedIndicationSummary({
    record,
}: ConfirmedIndicationSummaryProps) {
    const indication = record.indication;
    const confirmation = record.confirmation;
    const hasRepairRecord = Boolean(record.repair);
    const emissionRate =
        indication?.emissionRateKgHr !== null &&
        indication?.emissionRateKgHr !== undefined
            ? indication.emissionRateKgHr
            : null;

    return (
        <Card
            aria-labelledby='repair-indication-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5'>
                <div>
                    <div className='text-[11px] font-semibold uppercase tracking-wider text-slate-500'>
                        Stage 03 / Repair
                    </div>
                    <h1
                        id='repair-indication-heading'
                        className='mt-0.5 text-base font-semibold text-slate-900'
                    >
                        Repair &amp; impact assessment
                    </h1>
                </div>
                <div className='flex flex-wrap items-center gap-2'>
                    <Badge
                        variant='outline'
                        className='rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B]'
                    >
                        Field confirmed
                    </Badge>
                    <Badge
                        variant='outline'
                        className={
                            hasRepairRecord
                                ? 'rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B]'
                                : 'rounded-md border-[#D95F18]/25 bg-[#D95F18]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#D95F18]'
                        }
                    >
                        {hasRepairRecord ? 'Repair recorded' : 'Awaiting repair record'}
                    </Badge>
                </div>
            </div>

            <dl className={styles.summaryStripGrid}>
                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Plume ID
                    </dt>
                    <dd className='mt-1 break-all font-mono text-xs font-semibold text-slate-900'>
                        {record.id}
                    </dd>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Field outcome
                    </dt>
                    <dd className='mt-1 text-xs font-semibold text-slate-900'>
                        {confirmation?.outcome ?? 'Not provided'}
                    </dd>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Emission rate
                    </dt>
                    <dd className='mt-0.5 flex items-baseline gap-1.5'>
                        <span className='text-xl font-bold tracking-tight text-slate-900 tabular-nums'>
                            {emissionRate !== null
                                ? emissionRate.toLocaleString(undefined, {
                                      maximumFractionDigits: 1,
                                  })
                                : 'Not provided'}
                        </span>
                        {emissionRate !== null && (
                            <span className='text-xs font-medium text-slate-500'>kg/hr</span>
                        )}
                    </dd>
                </div>

                <div className='min-w-0'>
                    <dt className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                        Confirmed by
                    </dt>
                    <dd className='mt-1 text-xs font-semibold text-slate-900'>
                        {confirmation?.technician ?? 'Not provided'}
                    </dd>
                </div>
            </dl>
        </Card>
    );
}
