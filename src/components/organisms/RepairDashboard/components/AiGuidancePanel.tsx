import { useState } from 'react';
import classNames from 'classnames';
import { FileSearch, RefreshCw, ScanSearch, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { LifecycleRecord } from '@/lifecycle';

interface AiGuidancePanelProps {
    record: LifecycleRecord;
}

interface AiGuidanceData {
    plainLanguageSummary: string;
    evidenceUsed: string[];
    missingInformation: string[];
    safetyCautions: string[];
    referencedSources: string[];
    guidanceOnlyNotice: string;
    generatedAtUtc: string;
}

type LabToolId = 'context' | 'repair' | 'evidence';

const LAB_TOOLS: Array<{
    id: LabToolId;
    title: string;
    description: string;
    icon: typeof FileSearch;
}> = [
    {
        id: 'context',
        title: 'Investigation context',
        description: 'Summarize the plume, confirmation, and repair history.',
        icon: FileSearch,
    },
    {
        id: 'repair',
        title: 'Repair analysis',
        description:
            'Provide contextual guidance based on recorded equipment defects.',
        icon: Wrench,
    },
    {
        id: 'evidence',
        title: 'Evidence interpretation',
        description: 'Explain available satellite and ground-level evidence.',
        icon: ScanSearch,
    },
];

export function AiGuidancePanel({ record }: AiGuidancePanelProps) {
    const [selectedTool, setSelectedTool] = useState<LabToolId | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [guidance, setGuidance] = useState<AiGuidanceData | null>(null);

    const runGuidanceRequest = async (toolId: LabToolId) => {
        setSelectedTool(toolId);
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/ai/guidance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plumeId: record.id,
                    stage: 'Repair',
                    equipment: record.repair?.equipment ?? null,
                    defect: record.repair?.defect ?? null,
                    emissionRateKgHr: record.indication?.emissionRateKgHr ?? null,
                    windSpeedMs: record.indication?.windSpeedMs ?? null,
                    confirmationOutcome: record.confirmation?.outcome ?? null,
                    notes: record.confirmation?.notes ?? null,
                    availableSources: ['Carbon Mapper', 'NASA EMIT', 'UNEP MARS'],
                }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as {
                    error?: string;
                };
                throw new Error(payload.error || `Server returned ${response.status}`);
            }
            const data = (await response.json()) as AiGuidanceData;
            setGuidance(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Failed to load AI guidance.'
            );
        } finally {
            setLoading(false);
        }
    };

    const activeToolMeta = LAB_TOOLS.find((t) => t.id === selectedTool) ?? null;

    return (
        <Card
            aria-labelledby='ai-guidance-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5'>
                <div>
                    <h2
                        id='ai-guidance-heading'
                        className='text-sm font-semibold text-slate-900'
                    >
                        04 — Intelligence lab
                    </h2>
                    <p className='mt-0.5 text-xs text-slate-500'>
                        Contextual analysis tools powered by the server guidance service.
                    </p>
                </div>
                <Badge
                    variant='outline'
                    className='rounded-md border-[#A9CDBD] bg-[#DCEFE6] px-2.5 py-0.5 text-[11px] font-medium text-[#1E293B]'
                >
                    Advisory only
                </Badge>
            </div>

            <div className='flex flex-col gap-4 lg:flex-row lg:items-stretch'>
                {/* Coze-style Tool Selector List */}
                <div className='w-full overflow-hidden rounded-lg border border-solid border-slate-200 bg-white lg:w-[46%] lg:shrink-0'>
                    <div className='divide-y divide-slate-200/80'>
                        {LAB_TOOLS.map((tool) => {
                            const Icon = tool.icon;
                            const isSelected = selectedTool === tool.id;
                            return (
                                <button
                                    key={tool.id}
                                    type='button'
                                    disabled={loading}
                                    onClick={() => {
                                        if (guidance && !loading) {
                                            setSelectedTool(tool.id);
                                        } else {
                                            void runGuidanceRequest(tool.id);
                                        }
                                    }}
                                    className={classNames(
                                        'flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors duration-150 disabled:cursor-wait disabled:opacity-70',
                                        isSelected
                                            ? 'bg-[#DCEFE6]/55'
                                            : 'bg-white hover:bg-slate-50/80'
                                    )}
                                >
                                    <div className='flex min-w-0 items-start gap-3'>
                                        <span
                                            className={classNames(
                                                'mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-solid',
                                                isSelected
                                                    ? 'border-[#A9CDBD] bg-white text-[#1E293B]'
                                                    : 'border-slate-200 bg-[#F8FAFC] text-slate-600'
                                            )}
                                        >
                                            <Icon className='h-4 w-4' />
                                        </span>
                                        <div className='min-w-0'>
                                            <div className='text-xs font-semibold text-slate-900'>
                                                {tool.title}
                                            </div>
                                            <div className='mt-0.5 text-[11px] leading-snug text-slate-500'>
                                                {tool.description}
                                            </div>
                                        </div>
                                    </div>
                                    <span className='shrink-0 rounded-md border border-solid border-[#A9CDBD] bg-[#DCEFE6] px-2 py-0.5 text-[10px] font-medium text-[#1E293B]'>
                                        Available
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Results Area */}
                <div className='flex flex-1 flex-col justify-between rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] p-4'>
                    {!selectedTool && !loading && !error && (
                        <div className='flex flex-1 flex-col items-start justify-center py-6'>
                            <div className='text-xs font-semibold text-slate-800'>
                                Select an analysis tool
                            </div>
                            <p className='mt-1 max-w-md text-xs leading-relaxed text-slate-500'>
                                Choose Investigation context, Repair analysis, or Evidence
                                interpretation to generate advisory guidance from the
                                current plume and repair record.
                            </p>
                        </div>
                    )}

                    {loading && (
                        <div className='flex flex-1 items-center py-6 text-xs text-slate-600'>
                            Generating contextual guidance...
                        </div>
                    )}

                    {error && !loading && (
                        <div
                            role='alert'
                            className='rounded-lg border border-solid border-red-200 bg-red-50 p-3 text-xs text-red-900'
                        >
                            {error}
                        </div>
                    )}

                    {guidance && activeToolMeta && !loading && !error && (
                        <div className='space-y-3'>
                            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5'>
                                <span className='text-xs font-semibold text-slate-900'>
                                    {activeToolMeta.title}
                                </span>
                                <Button
                                    type='button'
                                    variant='outline'
                                    size='sm'
                                    onClick={() => void runGuidanceRequest(activeToolMeta.id)}
                                    className='h-7 bg-white px-2.5 text-[11px]'
                                >
                                    <RefreshCw className='mr-1.5 h-3 w-3' />
                                    Refresh
                                </Button>
                            </div>

                            {activeToolMeta.id === 'context' && (
                                <div className='space-y-2.5 text-xs text-slate-700'>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Summary
                                        </div>
                                        <p className='mt-0.5 leading-relaxed text-slate-800'>
                                            {guidance.plainLanguageSummary}
                                        </p>
                                    </div>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Missing information
                                        </div>
                                        <p className='mt-0.5 text-slate-600'>
                                            {guidance.missingInformation.length > 0
                                                ? guidance.missingInformation.join(', ')
                                                : 'None'}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {activeToolMeta.id === 'repair' && (
                                <div className='space-y-2.5 text-xs text-slate-700'>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Repair guidance
                                        </div>
                                        <p className='mt-0.5 leading-relaxed text-slate-800'>
                                            {guidance.plainLanguageSummary}
                                        </p>
                                    </div>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Safety cautions
                                        </div>
                                        <p className='mt-0.5 leading-relaxed text-slate-700'>
                                            {guidance.safetyCautions.join(' ')}
                                        </p>
                                    </div>
                                    {guidance.missingInformation.length > 0 && (
                                        <div>
                                            <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                                Missing information
                                            </div>
                                            <p className='mt-0.5 text-slate-600'>
                                                {guidance.missingInformation.join(', ')}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {activeToolMeta.id === 'evidence' && (
                                <div className='space-y-2.5 text-xs text-slate-700'>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Evidence used
                                        </div>
                                        <ul className='mt-1 list-disc space-y-0.5 pl-4 text-slate-700'>
                                            {guidance.evidenceUsed.map((item) => (
                                                <li key={item}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <div className='text-[10px] font-semibold uppercase tracking-wider text-slate-500'>
                                            Referenced sources
                                        </div>
                                        <p className='mt-0.5 text-slate-600'>
                                            {guidance.referencedSources.join(' · ')}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <p className='mt-4 border-t border-slate-200/80 pt-2.5 text-[11px] leading-relaxed text-slate-500'>
                        {guidance?.guidanceOnlyNotice ??
                            'Advisory only — generated guidance never independently confirms a leak, authorizes repairs, or changes investigation stages.'}
                    </p>
                </div>
            </div>
        </Card>
    );
}
