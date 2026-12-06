import { useState, type FormEvent } from 'react';
import type {
    LifecycleRecord,
    OverallValidationEvaluation,
    SatelliteEvidenceRecord,
    ValidationRecord,
} from '@/lifecycle';
import styles from './ValidationSections.module.scss';

interface ReviewerSignOffFormProps {
    record: LifecycleRecord;
    evaluation: OverallValidationEvaluation;
    satelliteFollowUp: SatelliteEvidenceRecord[];
    onSave: (validation: ValidationRecord) => void;
}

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
        <section className={styles.card} aria-labelledby='reviewer-signoff-heading'>
            <h2 id='reviewer-signoff-heading' className={styles.heading}>
                Overall Validation Result & Reviewer Sign-Off
            </h2>
            <p className={styles.notice}>
                <strong>Derived Verdict:</strong> {evaluation.verdict}
                <br />
                <strong>Reasons:</strong> {evaluation.reasons.join(' ')}
            </p>
            <form className={styles.form} onSubmit={handleSubmit}>
                <div className={styles.fieldGroup}>
                    <label htmlFor='val-reviewer'>Reviewer Name</label>
                    <input
                        id='val-reviewer'
                        type='text'
                        required
                        value={reviewerName}
                        onChange={(e) => setReviewerName(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='val-date'>Review Date (UTC)</label>
                    <input
                        id='val-date'
                        type='date'
                        required
                        value={reviewDateUtc}
                        onChange={(e) => setReviewDateUtc(e.target.value)}
                    />
                </div>
                <div className={styles.fieldGroup}>
                    <label htmlFor='val-decision'>Reviewer Decision</label>
                    <select
                        id='val-decision'
                        value={reviewDecision}
                        onChange={(e) =>
                            setReviewDecision(
                                e.target.value as 'close' | 'monitor' | 're_inspect'
                            )
                        }
                    >
                        <option value='close'>Close</option>
                        <option value='monitor'>Monitor</option>
                        <option value='re_inspect'>Re-inspect</option>
                    </select>
                </div>
                <div className={`${styles.fieldGroup} ${styles.fullWidth}`}>
                    <label htmlFor='val-rationale'>Decision Rationale</label>
                    <textarea
                        id='val-rationale'
                        rows={3}
                        required
                        value={reviewRationale}
                        onChange={(e) => setReviewRationale(e.target.value)}
                    />
                </div>
                <div className={`${styles.actionsRow} ${styles.fullWidth}`}>
                    <button type='submit' className={styles.primaryBtn}>
                        Save Validation Sign-Off
                    </button>
                    <button
                        type='button'
                        className={styles.secondaryBtn}
                        onClick={handleExportJson}
                    >
                        Export JSON Report
                    </button>
                </div>
                {savedFeedback && (
                    <p className={`${styles.notice} ${styles.fullWidth}`} role='status'>
                        {savedFeedback}
                    </p>
                )}
            </form>
        </section>
    );
}
