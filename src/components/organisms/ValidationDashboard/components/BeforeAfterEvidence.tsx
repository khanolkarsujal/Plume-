import type { GroundComparisonResult, LifecycleRecord } from '@/lifecycle';
import styles from './ValidationSections.module.scss';

interface BeforeAfterEvidenceProps {
    record: LifecycleRecord;
    ground: GroundComparisonResult;
}

export function BeforeAfterEvidence({
    record,
    ground,
}: BeforeAfterEvidenceProps) {
    const beforeRate = record.indication?.emissionRateKgHr ?? null;
    const repair = record.repair;

    return (
        <section className={styles.card} aria-labelledby='before-after-heading'>
            <h2 id='before-after-heading' className={styles.heading}>
                Before / After Evidence & Ground Verdict
            </h2>
            <dl className={styles.dl}>
                <div>
                    <dt>Baseline Indication</dt>
                    <dd>{beforeRate !== null ? `${beforeRate} kg/hr` : 'Not provided'}</dd>
                </div>
                <div>
                    <dt>Post-Repair Measurement</dt>
                    <dd>
                        {repair?.postRepairValue !== null &&
                        repair?.postRepairValue !== undefined
                            ? `${repair.postRepairValue} ${repair.postRepairUnit ?? ''}`.trim()
                            : 'Not provided'}
                    </dd>
                </div>
                <div>
                    <dt>Post-Repair Method</dt>
                    <dd>{repair?.postRepairMethod ?? 'Not provided'}</dd>
                </div>
                <div>
                    <dt>Ground Verdict</dt>
                    <dd>{ground.groundVerdict.replace(/_/g, ' ')}</dd>
                </div>
            </dl>
            {ground.mismatchWarning && (
                <p className={styles.warningNotice} role='alert'>
                    {ground.mismatchWarning}
                </p>
            )}
        </section>
    );
}
