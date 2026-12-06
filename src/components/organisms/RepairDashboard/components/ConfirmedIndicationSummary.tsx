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

    return (
        <section className={styles.card} aria-labelledby='repair-indication-heading'>
            <h2 id='repair-indication-heading' className={styles.heading}>
                Confirmed Indication Summary
            </h2>
            <dl className={styles.dl}>
                <div>
                    <dt>Plume ID</dt>
                    <dd>{record.id}</dd>
                </div>
                <div>
                    <dt>Field Outcome</dt>
                    <dd>{confirmation?.outcome ?? 'Not provided'}</dd>
                </div>
                <div>
                    <dt>Emission Rate</dt>
                    <dd>
                        {indication?.emissionRateKgHr !== null &&
                        indication?.emissionRateKgHr !== undefined
                            ? `${indication.emissionRateKgHr} kg/hr`
                            : 'Not provided'}
                    </dd>
                </div>
                <div>
                    <dt>Confirmed By</dt>
                    <dd>{confirmation?.technician ?? 'Not provided'}</dd>
                </div>
            </dl>
        </section>
    );
}
