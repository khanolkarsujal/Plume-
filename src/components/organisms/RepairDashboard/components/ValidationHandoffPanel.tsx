import Link from 'next/link';
import { canTransitionToValidation, type LifecycleRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface ValidationHandoffPanelProps {
    record: LifecycleRecord | null;
}

export function ValidationHandoffPanel({ record }: ValidationHandoffPanelProps) {
    const unlocked = canTransitionToValidation(record);

    return (
        <section className={styles.card} aria-labelledby='validation-handoff-heading'>
            <h2 id='validation-handoff-heading' className={styles.heading}>
                Handoff to Validation
            </h2>
            {unlocked ? (
                <Link href='/validation' className={styles.primaryBtn}>
                    Proceed to Validation
                </Link>
            ) : (
                <p className={styles.warningNotice} role='status'>
                    Validation is unavailable until repair details (or documented deferral)
                    and post-repair measurement status are saved.
                </p>
            )}
        </section>
    );
}
