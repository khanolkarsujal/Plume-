import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { RepairRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface RepairPlanningFormProps {
    initialValue: RepairRecord | null;
    onSave: (record: RepairRecord) => void;
}

const inputClass =
    'box-border h-9 w-full rounded-lg border border-solid border-slate-200 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#D95F18] focus:outline-none';

const labelClass = 'block text-[11px] font-medium text-slate-700';

const groupHeadingClass =
    'text-[11px] font-semibold uppercase tracking-wider text-slate-500';

export function RepairPlanningForm({
    initialValue,
    onSave,
}: RepairPlanningFormProps) {
    const [equipment, setEquipment] = useState(initialValue?.equipment ?? '');
    const [defect, setDefect] = useState(initialValue?.defect ?? '');
    const [inspectionDateUtc, setInspectionDateUtc] = useState(
        initialValue?.inspectionDateUtc ?? new Date().toISOString().slice(0, 10)
    );
    const [technician, setTechnician] = useState(initialValue?.technician ?? '');
    const [actionTaken, setActionTaken] = useState<'repaired' | 'deferred'>(
        initialValue?.actionTaken ?? 'repaired'
    );
    const [deferralReason, setDeferralReason] = useState(
        initialValue?.deferralReason ?? ''
    );
    const [safetyAcknowledged, setSafetyAcknowledged] = useState(
        initialValue?.safetyAcknowledged ?? false
    );
    const [maintenanceReviewedBy, setMaintenanceReviewedBy] = useState(
        initialValue?.maintenanceReviewedBy ?? ''
    );
    const [postRepairMethod, setPostRepairMethod] = useState(
        initialValue?.postRepairMethod ?? 'Optical Gas Imaging (OGI)'
    );
    const [postRepairDateUtc, setPostRepairDateUtc] = useState(
        initialValue?.postRepairDateUtc ?? new Date().toISOString().slice(0, 10)
    );
    const [postRepairValue, setPostRepairValue] = useState<string>(
        initialValue?.postRepairValue !== null &&
            initialValue?.postRepairValue !== undefined
            ? String(initialValue.postRepairValue)
            : ''
    );
    const [postRepairUnit, setPostRepairUnit] = useState(
        initialValue?.postRepairUnit ?? 'kg/hr'
    );
    const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        const numericValue =
            postRepairValue.trim() === '' ? null : Number(postRepairValue);
        onSave({
            equipment: equipment.trim(),
            defect: defect.trim(),
            inspectionDateUtc,
            technician: technician.trim(),
            actionTaken,
            deferralReason:
                actionTaken === 'deferred' ? deferralReason.trim() || null : null,
            safetyAcknowledged,
            maintenanceReviewedBy: maintenanceReviewedBy.trim() || null,
            postRepairMethod: postRepairMethod.trim() || null,
            postRepairDateUtc: postRepairDateUtc || null,
            postRepairValue:
                numericValue !== null && !Number.isNaN(numericValue)
                    ? numericValue
                    : null,
            postRepairUnit: postRepairUnit.trim() || null,
            postRepairEvidenceStatus:
                numericValue !== null && !Number.isNaN(numericValue)
                    ? 'recorded'
                    : 'missing',
            savedAtUtc: new Date().toISOString(),
            isSimulated: true,
        });
        setSavedFeedback('Repair & post-repair measurement record saved.');
    };

    return (
        <Card
            aria-labelledby='repair-planning-heading'
            className='w-full rounded-xl border border-solid border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
        >
            <div className='mb-4 border-b border-slate-100 pb-3.5'>
                <h2
                    id='repair-planning-heading'
                    className='text-sm font-semibold text-slate-900'
                >
                    01 — Repair record
                </h2>
                <p className='mt-0.5 text-xs text-slate-500'>
                    Record the equipment, defect, repair performed, and post-repair
                    measurement.
                </p>
            </div>

            <p className='mb-5 rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-[11px] leading-relaxed text-slate-600'>
                Static safety checks: verify isolation, LOTO, hot-work permits, and
                manufacturer torque/seal procedures before work.
            </p>

            <form onSubmit={handleSubmit} className='space-y-5'>
                {/* Group 1: Equipment & defect */}
                <div className='space-y-2.5'>
                    <div className={groupHeadingClass}>Equipment &amp; defect</div>
                    <div className={styles.repairFieldGrid}>
                        <div className='space-y-1'>
                            <label htmlFor='rep-equipment' className={labelClass}>
                                Equipment
                            </label>
                            <input
                                id='rep-equipment'
                                type='text'
                                required
                                value={equipment}
                                onChange={(e) => setEquipment(e.target.value)}
                                placeholder='e.g. Compressor rod packing'
                                className={inputClass}
                            />
                        </div>
                        <div className='space-y-1'>
                            <label htmlFor='rep-defect' className={labelClass}>
                                Defect
                            </label>
                            <input
                                id='rep-defect'
                                type='text'
                                required
                                value={defect}
                                onChange={(e) => setDefect(e.target.value)}
                                placeholder='e.g. Worn seal / loose flange'
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {/* Group 2: Repair details */}
                <div className='space-y-2.5 border-t border-slate-100 pt-4'>
                    <div className={groupHeadingClass}>Repair details</div>
                    <div className={styles.repairFieldGrid}>
                        <div className='space-y-1'>
                            <label htmlFor='rep-date' className={labelClass}>
                                Inspection Date (UTC)
                            </label>
                            <input
                                id='rep-date'
                                type='date'
                                required
                                value={inspectionDateUtc}
                                onChange={(e) => setInspectionDateUtc(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className='space-y-1'>
                            <label htmlFor='rep-tech' className={labelClass}>
                                Technician
                            </label>
                            <input
                                id='rep-tech'
                                type='text'
                                required
                                value={technician}
                                onChange={(e) => setTechnician(e.target.value)}
                                placeholder='Technician name'
                                className={inputClass}
                            />
                        </div>
                        <div className={`space-y-1 ${actionTaken !== 'deferred' ? styles.fullSpan : ''}`}>
                            <label htmlFor='rep-action' className={labelClass}>
                                Repair Action
                            </label>
                            <select
                                id='rep-action'
                                value={actionTaken}
                                onChange={(e) =>
                                    setActionTaken(e.target.value as 'repaired' | 'deferred')
                                }
                                className={inputClass}
                            >
                                <option value='repaired'>Repaired</option>
                                <option value='deferred'>Deferred (documented)</option>
                            </select>
                        </div>
                        {actionTaken === 'deferred' && (
                            <div className={`space-y-1 ${styles.fullSpan}`}>
                                <label htmlFor='rep-deferral' className={labelClass}>
                                    Deferral Rationale
                                </label>
                                <textarea
                                    id='rep-deferral'
                                    rows={2}
                                    required
                                    value={deferralReason}
                                    onChange={(e) => setDeferralReason(e.target.value)}
                                    className='box-border w-full rounded-lg border border-solid border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#D95F18] focus:outline-none'
                                />
                            </div>
                        )}
                    </div>
                </div>

                {/* Group 3: Post-repair measurement */}
                <div className='space-y-2.5 border-t border-slate-100 pt-4'>
                    <div className={groupHeadingClass}>Post-repair measurement</div>
                    <div className={styles.repairFieldGrid}>
                        <div className='space-y-1'>
                            <label htmlFor='rep-post-method' className={labelClass}>
                                Post-Repair Method
                            </label>
                            <input
                                id='rep-post-method'
                                type='text'
                                required
                                value={postRepairMethod}
                                onChange={(e) => setPostRepairMethod(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className='space-y-1'>
                            <label htmlFor='rep-post-date' className={labelClass}>
                                Post-Repair Date (UTC)
                            </label>
                            <input
                                id='rep-post-date'
                                type='date'
                                required
                                value={postRepairDateUtc}
                                onChange={(e) => setPostRepairDateUtc(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                        <div className='space-y-1'>
                            <label htmlFor='rep-post-val' className={labelClass}>
                                Post-Repair Value (numeric)
                            </label>
                            <input
                                id='rep-post-val'
                                type='number'
                                step='any'
                                required
                                value={postRepairValue}
                                onChange={(e) => setPostRepairValue(e.target.value)}
                                placeholder='0.0'
                                className={`${inputClass} tabular-nums`}
                            />
                        </div>
                        <div className='space-y-1'>
                            <label htmlFor='rep-post-unit' className={labelClass}>
                                Unit
                            </label>
                            <input
                                id='rep-post-unit'
                                type='text'
                                required
                                value={postRepairUnit}
                                onChange={(e) => setPostRepairUnit(e.target.value)}
                                className={inputClass}
                            />
                        </div>
                    </div>
                </div>

                {/* Group 4: Safety & professional review */}
                <div className='space-y-3 border-t border-slate-100 pt-4'>
                    <div className={groupHeadingClass}>
                        Safety &amp; professional review
                    </div>
                    <div className='space-y-1'>
                        <label htmlFor='rep-reviewer' className={labelClass}>
                            Maintenance Professional Review
                        </label>
                        <input
                            id='rep-reviewer'
                            type='text'
                            required
                            value={maintenanceReviewedBy}
                            onChange={(e) => setMaintenanceReviewedBy(e.target.value)}
                            placeholder='Reviewer name / license'
                            className={inputClass}
                        />
                    </div>

                    <label
                        htmlFor='rep-safety'
                        className='flex cursor-pointer items-start gap-2.5 rounded-lg border border-solid border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs text-slate-700'
                    >
                        <input
                            id='rep-safety'
                            type='checkbox'
                            required
                            checked={safetyAcknowledged}
                            onChange={(e) => setSafetyAcknowledged(e.target.checked)}
                            className='mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#D95F18]'
                        />
                        <span className='leading-relaxed'>
                            I acknowledge that site permits, LOTO, and manufacturer
                            procedures take precedence over any tool guidance.
                        </span>
                    </label>
                </div>

                <div className='space-y-2.5 border-t border-slate-100 pt-4'>
                    <Button
                        type='submit'
                        variant='secondary'
                        className='h-10 w-full rounded-lg border border-solid border-[#A9CDBD] bg-[#DCEFE6] text-xs font-semibold text-[#1E293B] shadow-none transition-colors hover:bg-[#CBE5D9] active:bg-[#BBDACA]'
                    >
                        Save Repair Record
                    </Button>
                    {savedFeedback && (
                        <p
                            role='status'
                            className='rounded-lg border border-solid border-[#A9CDBD] bg-[#DCEFE6]/50 px-3 py-2 text-xs font-medium text-[#1E293B]'
                        >
                            {savedFeedback}
                        </p>
                    )}
                </div>
            </form>
        </Card>
    );
}
