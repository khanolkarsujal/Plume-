import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type {
    LifecycleRecord,
    OverallValidationEvaluation,
    SatelliteEvidenceRecord,
    ValidationRecord,
} from '@/lifecycle';

interface ReviewerSignOffFormProps {
    record: LifecycleRecord;
    evaluation: OverallValidationEvaluation;
    satelliteFollowUp: SatelliteEvidenceRecord[];
    onSave: (validation: ValidationRecord) => void;
}

const inputClass =
    'box-border h-9 w-full rounded-lg border border-solid border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#D95F18] focus:outline-none';

const labelClass =
    'block text-[10px] font-semibold uppercase tracking-wider text-slate-500';

export function ReviewerSignOffForm({
    record,
    evaluation,
    satelliteFollowUp,
    onSave,
}: ReviewerSignOffFormProps) {
    const [reviewerName, setReviewerName] = useState(
        record.validation?.reviewerName ?? ''
    );
    const [reviewDateUtc, setReviewDateUtc] = useState(
        record.validation?.reviewDateUtc ?? new Date().toISOString().slice(0, 10)
    );
    const [reviewDecision, setReviewDecision] = useState<
        'close' | 'monitor' | 're_inspect'
    >(record.validation?.reviewDecision ?? 'monitor');
    const [reviewRationale, setReviewRationale] = useState(
        record.validation?.reviewRationale ?? ''
    );
    const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        onSave({
            verdict: evaluation.verdict,
            evidenceReasons: evaluation.reasons,
            satelliteFollowUp,
            reviewerName: reviewerName.trim(),
            reviewDateUtc,
            reviewDecision,
            reviewRationale: reviewRationale.trim(),
            savedAtUtc: new Date().toISOString(),
        });
        setSavedFeedback(`Validation saved with verdict: ${evaluation.verdict}.`);
    };

    const handleExportJson = () => {
        const exportPayload = {
            exportedAtUtc: new Date().toISOString(),
            lifecycleRecord: record,
            derivedEvaluation: evaluation,
        };
        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
            type: 'application/json',
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `plume-validation-${record.id}.json`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <Card
            aria-labelledby='reviewer-signoff-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 border-b border-slate-100 pb-3.5'>
                <h2
                    id='reviewer-signoff-heading'
                    className='text-sm font-semibold text-slate-900'
                >
                    02 — Reviewer sign-off
                </h2>
                <p className='mt-0.5 text-xs text-slate-500'>
                    Record final audit decision and rationale.
                </p>
            </div>

            <form onSubmit={handleSubmit} className='space-y-3.5'>
                <div className='space-y-1'>
                    <label htmlFor='val-reviewer' className={labelClass}>
                        Reviewer Name
                    </label>
                    <input
                        id='val-reviewer'
                        type='text'
                        required
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                        placeholder='Enter reviewer name'
                        className={inputClass}
                    />
                </div>

                <div className='space-y-1'>
                    <label htmlFor='val-date' className={labelClass}>
                        Review Date (UTC)
                    </label>
                    <input
                        id='val-date'
                        type='date'
                        required
                        value={reviewDateUtc}
                        onChange={(e) => setReviewDateUtc(e.target.value)}
                        className={inputClass}
                    />
                </div>

                <div className='space-y-1'>
                    <label htmlFor='val-decision' className={labelClass}>
                        Reviewer Decision
                    </label>
                    <select
                        id='val-decision'
                        value={reviewDecision}
                        onChange={(e) =>
                            setReviewDecision(
                                e.target.value as 'close' | 'monitor' | 're_inspect'
                            )
                        }
                        className={inputClass}
                    >
                        <option value='close'>Close</option>
                        <option value='monitor'>Monitor</option>
                        <option value='re_inspect'>Re-inspect</option>
                    </select>
                </div>

                <div className='space-y-1'>
                    <label htmlFor='val-rationale' className={labelClass}>
                        Decision Rationale
                    </label>
                    <textarea
                        id='val-rationale'
                        rows={3}
                        required
                        value={reviewRationale}
                        onChange={(e) => setReviewRationale(e.target.value)}
                        placeholder='Enter rationale...'
                        className='box-border w-full rounded-lg border border-solid border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#D95F18] focus:outline-none'
                    />
                </div>

                <div className='space-y-2 border-t border-slate-100 pt-3.5'>
                    <Button
                        type='submit'
                        variant='secondary'
                        className='h-10 w-full rounded-lg border border-solid border-[#A9CDBD] bg-[#DCEFE6] text-xs font-semibold text-[#1E293B] shadow-none transition-colors hover:bg-[#CBE5D9] active:bg-[#BBDACA]'
                    >
                        Save Validation Sign-Off
                    </Button>
                    <Button
                        type='button'
                        variant='outline'
                        onClick={handleExportJson}
                        className='h-9 w-full rounded-lg border border-solid border-slate-200 bg-white text-xs font-medium text-slate-700 shadow-none hover:bg-slate-50'
                    >
                        Export JSON Report
                    </Button>
                </div>

                {savedFeedback && (
                    <p
                        role='status'
                        className='rounded-lg border border-solid border-[#A9CDBD] bg-[#DCEFE6]/50 px-3 py-2 text-xs font-medium text-[#1E293B]'
                    >
                        {savedFeedback}
                    </p>
                )}
            </form>
        </Card>
    );
}
