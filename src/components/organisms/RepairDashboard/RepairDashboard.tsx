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
            {/* A. Confirmed Indication Summary */}
            <ConfirmedIndicationSummary record={record} />

            {/* B. Equipment Repair Record + C. Observation Impact & Validation Handoff */}
            <div className={styles.repairWorkspaceGrid}>
                <div className={styles.mainColumn}>
                    <RepairPlanningForm
                        initialValue={record.repair}
                        onSave={(repair) => {
                            saveRepair(repair);
                            void syncToServer();
                        }}
                    />
                </div>
                <aside
                    className={styles.sideColumn}
                    aria-label='Observation impact and validation handoff'
                >
                    <ImpactEstimatePanel record={record} />
                    <ValidationHandoffPanel record={record} />
                </aside>
            </div>

            {/* D. Intelligence Lab */}
            <AiGuidancePanel record={record} />
        </div>
    );
};

export default RepairDashboard;
