import classNames from 'classnames';
import Link from 'next/link';
import { useRouter } from 'next/router';
import styles from './WorkflowNav.module.scss';

export interface WorkflowStep {
    step: number;
    label: string;
    href: string;
}

const WORKFLOW_STEPS: WorkflowStep[] = [
    { step: 1, label: 'Indication', href: '/' },
    { step: 2, label: 'Confirmation', href: '/confirmation' },
    { step: 3, label: 'Repair', href: '/repair' },
    { step: 4, label: 'Validation', href: '/validation' }
];

const WorkflowNav = () => {
    const { pathname } = useRouter();

    return (
        <nav className={styles.nav} aria-label='Workflow navigation'>
            <ol className={styles.list}>
                {WORKFLOW_STEPS.map(({ step, label, href }, index) => {
                    const isActive = pathname === href;

                    return (
                        <li key={href} className={styles.item}>
                            <Link
                                href={href}
                                className={classNames(styles.link, {
                                    [styles.isActive]: isActive
                                })}
                                aria-current={isActive ? 'step' : undefined}
                            >
                                <span className={styles.badge}>{step}</span>
                                <span className={styles.label}>{label}</span>
                            </Link>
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
