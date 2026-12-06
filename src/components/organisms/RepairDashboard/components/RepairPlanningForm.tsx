import { useState, type FormEvent } from 'react';
import type { RepairRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface RepairPlanningFormProps {
    initialValue: RepairRecord | null;
    onSave: (record: RepairRecord) => void;
}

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
        <section className={styles.card} aria-labelledby='repair-planning-heading'>
            <h2 id='repair-planning-heading' className={styles.heading}>
                Equipment, Repair & Post-Repair Measurement
            </h2>
            <p className={styles.notice}>
                Static safety checks: verify isolation, LOTO, hot-work permits, and
                manufacturer torque/seal procedures before work.
            </p>
            <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-equipment'>Equipment</label>
                    <input
                        id='rep-equipment'
                        type='text'
                        required
                        value={equipment}
                        onChange={(e) => setEquipment(e.target.value)}
                        placeholder='e.g. Compressor rod packing'
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-defect'>Defect</label>
                    <input
                        id='rep-defect'
                        type='text'
                        required
                        value={defect}
                        onChange={(e) => setDefect(e.target.value)}
                        placeholder='e.g. Worn seal / loose flange'
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-date'>Inspection Date (UTC)</label>
                    <input
                        id='rep-date'
                        type='date'
                        required
                        value={inspectionDateUtc}
                        onChange={(e) => setInspectionDateUtc(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-tech'>Technician</label>
                    <input
                        id='rep-tech'
                        type='text'
                        required
                        value={technician}
                        onChange={(e) => setTechnician(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-action'>Repair Action</label>
                    <select
                        id='rep-action'
                        value={actionTaken}
                        onChange={(e) =>
                            setActionTaken(e.target.value as 'repaired' | 'deferred')
                        }
                    >
                        <option value='repaired'>Repaired</option>
                        <option value='deferred'>Deferred (documented)</option>
                    </select>
                </div>
                {actionTaken === 'deferred' && (
                    <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                        <label htmlFor='rep-deferral'>Deferral Rationale</label>
                        <textarea
                            id='rep-deferral'
                            rows={2}
                            required
                            value={deferralReason}
                            onChange={(e) => setDeferralReason(e.target.value)}
                        />
                    </div>
                )}
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-post-method'>Post-Repair Method</label>
                    <input
                        id='rep-post-method'
                        type='text'
                        required
                        value={postRepairMethod}
                        onChange={(e) => setPostRepairMethod(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-post-date'>Post-Repair Date (UTC)</label>
                    <input
                        id='rep-post-date'
                        type='date'
                        required
                        value={postRepairDateUtc}
                        onChange={(e) => setPostRepairDateUtc(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-post-val'>Post-Repair Value (numeric)</label>
                    <input
                        id='rep-post-val'
                        type='number'
                        step='any'
                        required
                        value={postRepairValue}
                        onChange={(e) => setPostRepairValue(e.target.value)}
                        placeholder='0.0'
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-post-unit'>Unit</label>
                    <input
                        id='rep-post-unit'
                        type='text'
                        required
                        value={postRepairUnit}
                        onChange={(e) => setPostRepairUnit(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='rep-reviewer'>Maintenance Professional Review</label>
                    <input
                        id='rep-reviewer'
                        type='text'
                        required
                        value={maintenanceReviewedBy}
                        onChange={(e) => setMaintenanceReviewedBy(e.target.value)}
                        placeholder='Reviewer name / license'
                    />
                </div>
                <div className={`${styles.checkboxRow} ${styles.fullWidth}`}>
                    <input
                        id='rep-safety'
                        type='checkbox'
                        required
                        checked={safetyAcknowledged}
                        onChange={(e) => setSafetyAcknowledged(e.target.checked)}
                    />
                    <label htmlFor='rep-safety'>
                        I acknowledge that site permits, LOTO, and manufacturer procedures
                        take precedence over any tool guidance.
                    </label>
                </div>
                <div className={styles.fullWidth}>
                    <button type='submit' className={styles.primaryBtn}>
                        Save Repair Record
                    </button>
                    {savedFeedback && (
                        <p className={styles.notice} role='status' style={{ marginTop: 10 }}>
                            {savedFeedback}
                        </p>
                    )}
                </div>
            </form>
        </section>
    );
}
