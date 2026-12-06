import classNames from 'classnames';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
    getBlockingReason,
    getStageNavStatus,
    type LifecycleRecord,
    type LifecycleStage
} from '@/lifecycle';
import { useLifecycleStore } from '@/store/useLifecycleStore/useLifecycleStore';
import styles from './WorkflowNav.module.scss';

export interface WorkflowStep {
    step: number;
    label: LifecycleStage;
    href: string;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
    { step: 1, label: 'Indication', href: '/' },
    { step: 2, label: 'Confirmation', href: '/confirmation' },
    { step: 3, label: 'Repair', href: '/repair' },
    { step: 4, label: 'Validation', href: '/validation' }
];

interface WorkflowNavProps {
    record?: LifecycleRecord | null;
}

const WorkflowNav = ({ record: propRecord }: WorkflowNavProps) => {
    const { pathname } = useRouter();
    const storeRecord = useLifecycleStore((state) => state.record);
    const record = propRecord !== undefined ? propRecord : storeRecord;
    const activeStep =
        WORKFLOW_STEPS.find((s) => s.href === pathname)?.label ?? 'Indication';

    return (
        <nav className={styles.nav} aria-label='Workflow navigation'>
            <ol className={styles.list}>
                {WORKFLOW_STEPS.map(({ step, label, href }, index) => {
                    const isActive = pathname === href;
                    const status = getStageNavStatus(record, label, activeStep);
                    const isBlocked = status === 'blocked';
                    const blockingReason = isBlocked
                        ? getBlockingReason(record, label)
                        : null;

                    const statusText =
                        status === 'completed'
                            ? 'Completed'
                            : status === 'current'
                              ? 'Current'
                              : 'Blocked';

                    return (
                        <li key={href} className={styles.item}>
                            {isBlocked ? (
                                <span
                                    className={classNames(
                                        styles.link,
                                        styles.isBlocked
                                    )}
                                    aria-disabled='true'
                                    title={blockingReason ?? 'Stage blocked'}
                                >
                                    <span className={styles.badge}>{step}</span>
                                    <span className={styles.label}>
                                        {label} ({statusText})
                                    </span>
                                </span>
                            ) : (
                                <Link
                                    href={href}
                                    className={classNames(styles.link, {
                                        [styles.isActive]: isActive,
                                        [styles.isCompleted]:
                                            status === 'completed'
                                    })}
                                    aria-current={isActive ? 'step' : undefined}
                                >
                                    <span className={styles.badge}>{step}</span>
                                    <span className={styles.label}>
                                        {label}
                                        {status === 'completed'
                                            ? ` (${statusText})`
                                            : ''}
                                    </span>
                                </Link>
                            )}
                            {index < WORKFLOW_STEPS.length - 1 && (
                                <span className={styles.separator} aria-hidden='true'>
                                    /
                                </span>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

export default WorkflowNav;
