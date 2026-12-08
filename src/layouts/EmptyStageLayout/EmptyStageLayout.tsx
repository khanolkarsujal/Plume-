import type { ReactNode } from 'react';
import WorkflowNav from '@/components/organisms/WorkflowNav/WorkflowNav';
import styles from './EmptyStageLayout.module.scss';

const EmptyStageLayout = ({ children }: { children?: ReactNode }) => (
    <div className={styles.page}>
        <WorkflowNav />
        <div className={styles.content}>{children}</div>
    </div>
);

export default EmptyStageLayout;
