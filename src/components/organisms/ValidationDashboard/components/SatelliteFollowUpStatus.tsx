import type { SatelliteEvidenceRecord } from '@/lifecycle';
import styles from './ValidationSections.module.scss';

interface SatelliteFollowUpStatusProps {
    observations: SatelliteEvidenceRecord[];
    cutoffDateUtc: string | null;
}

export function SatelliteFollowUpStatus({
    observations,
    cutoffDateUtc,
}: SatelliteFollowUpStatusProps) {
    return (
        <section className={styles.card} aria-labelledby='sat-followup-heading'>
            <h2 id='sat-followup-heading' className={styles.heading}>
                Satellite Follow-Up Status
            </h2>
            <p className={styles.notice}>
                <strong>Strict cutoff date:</strong>{' '}
                {cutoffDateUtc ?? 'Not provided'} (only observations acquired strictly
                after this date are eligible).
            </p>
            <ul className={styles.statusList}>
                {observations.map((obs) => (
                    <li key={obs.source} className={styles.statusItem}>
                        <strong>{obs.source}</strong>: {obs.status}
                        {obs.reason ? ` — ${obs.reason}` : ''}
                    </li>
                ))}
            </ul>
        </section>
    );
}
