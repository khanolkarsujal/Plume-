'use client';

import { useLifecycleStore } from '@/store/useLifecycleStore/useLifecycleStore';
import { AiGuidancePanel } from './components/AiGuidancePanel';
import { ConfirmedIndicationSummary } from './components/ConfirmedIndicationSummary';
import { ImpactEstimatePanel } from './components/ImpactEstimatePanel';
import { RepairPlanningForm } from './components/RepairPlanningForm';
import styles from './components/RepairSections.module.scss';
import { ValidationHandoffPanel } from './components/ValidationHandoffPanel';

export const RepairDashboard = () => {
    const record = useLifecycleStore((state) => state.record);
    const saveRepair = useLifecycleStore((state) => state.saveRepair);
    const syncToServer = useLifecycleStore((state) => state.syncToServer);

    if (!record) {
        return null;
    }

    return (
        <div className={styles.container}>
            <div className={styles.mainColumn}>
                <ConfirmedIndicationSummary record={record} />
                <RepairPlanningForm
                    initialValue={record.repair}
                    onSave={(repair) => {
                        saveRepair(repair);
                        void syncToServer();
                    }}
                />
            </div>
            <aside className={styles.sideColumn} aria-label='Repair status and estimates'>
                <ValidationHandoffPanel record={record} />
                <ImpactEstimatePanel record={record} />
                <AiGuidancePanel record={record} />
            </aside>
        </div>
    );
};

export default RepairDashboard;
