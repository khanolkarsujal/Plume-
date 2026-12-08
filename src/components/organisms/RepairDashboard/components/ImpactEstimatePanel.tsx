import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import type { LifecycleRecord } from '@/lifecycle';

interface ImpactEstimatePanelProps {
    record: LifecycleRecord;
}

export function ImpactEstimatePanel({ record }: ImpactEstimatePanelProps) {
    const rateKgHr = record.indication?.emissionRateKgHr ?? null;
    const gwp100 = 28; // IPCC AR5 CH4 GWP100
    const co2eKgHr = rateKgHr !== null ? Number((rateKgHr * gwp100).toFixed(2)) : null;

    return (
        <Card
            aria-labelledby='impact-estimate-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-3.5 flex items-center justify-between gap-2 border-b border-slate-100 pb-3'>
                <h2
                    id='impact-estimate-heading'
                    className='text-sm font-semibold text-slate-900'
                >
                    02 — Observation impact
                </h2>
                <Badge
                    variant='outline'
                    className='rounded-md border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700'
                >
                    Model estimate
                </Badge>
            </div>

            <div className='space-y-3'>
                <div>
                    <div className='text-2xl font-bold tracking-tight text-slate-900 tabular-nums'>
                        {rateKgHr !== null
                            ? rateKgHr.toLocaleString(undefined, {
                                  maximumFractionDigits: 1,
                              })
                            : 'Not provided'}
                    </div>
                    <div className='mt-0.5 text-xs text-slate-500'>
                        Observed methane rate · kg/hr
                    </div>
                </div>

                <div className='border-t border-slate-100 pt-3'>
                    <div className='text-base font-semibold text-slate-900 tabular-nums'>
                        {co2eKgHr !== null
                            ? co2eKgHr.toLocaleString(undefined, {
                                  maximumFractionDigits: 1,
                              })
                            : 'Not provided'}
                    </div>
                    <div className='mt-0.5 text-xs text-slate-500'>
                        CO₂e rate · kg CO₂e/hr (GWP100 = 28)
                    </div>
                </div>

                <p className='rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-[11px] leading-relaxed text-slate-600'>
                    <strong className='font-semibold text-slate-800'>
                        Model estimate only:
                    </strong>{' '}
                    A single-observation rate must not be presented as annual emissions or
                    avoided methane savings.
                </p>

                <details className='group rounded-lg border border-solid border-slate-200 bg-white px-3 py-2 text-xs text-slate-600'>
                    <summary className='flex cursor-pointer list-none items-center justify-between font-medium text-slate-800'>
                        <span>Technical assumptions &amp; formula</span>
                        <ChevronDown className='h-3.5 w-3.5 text-slate-400 transition-transform group-open:rotate-180' />
                    </summary>
                    <p className='mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-600'>
                        Formula: CH₄ (kg/hr) × 28 (IPCC AR5 GWP100). Single-observation
                        basis; distinct from verified post-repair measurements and never
                        scaled to annual totals.
                    </p>
                </details>
            </div>
        </Card>
    );
}
