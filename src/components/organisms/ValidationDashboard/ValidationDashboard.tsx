'use client';

import {
    evaluateOverallValidation,
    type SatelliteEvidenceRecord,
} from '@/lifecycle';
import { useLifecycleStore } from '@/store/useLifecycleStore/useLifecycleStore';
import { BeforeAfterEvidence } from './components/BeforeAfterEvidence';
import { ReviewerSignOffForm } from './components/ReviewerSignOffForm';
import { SatelliteFollowUpStatus } from './components/SatelliteFollowUpStatus';
import styles from './components/ValidationSections.module.scss';

function buildDefaultFollowUp(fetchTimestampUtc: string): SatelliteEvidenceRecord[] {
    return [
        {
            source: 'Carbon Mapper',
            status: 'no_usable_data',
            acquisitionTimestampUtc: null,
            fetchTimestampUtc,
            longitude: null,
            latitude: null,
            emissionRateKgHr: null,
            uncertaintyKgHr: null,
            windSpeedMs: null,
            reason: 'No post-repair overpass available yet (~30-day public release lag).',
        },
        {
            source: 'NASA EMIT',
            status: 'no_usable_data',
            acquisitionTimestampUtc: null,
            fetchTimestampUtc,
            longitude: null,
            latitude: null,
            emissionRateKgHr: null,
            uncertaintyKgHr: null,
            windSpeedMs: null,
            reason: 'No post-repair clear-sky overpass after cutoff date.',
        },
        {
            source: 'UNEP MARS',
            status: 'no_usable_data',
            acquisitionTimestampUtc: null,
            fetchTimestampUtc,
            longitude: null,
            latitude: null,
            emissionRateKgHr: null,
            uncertaintyKgHr: null,
            windSpeedMs: null,
            reason: 'No post-repair alert recorded after cutoff date.',
        },
    ];
}

export const ValidationDashboard = () => {
    const record = useLifecycleStore((state) => state.record);
    const saveValidation = useLifecycleStore((state) => state.saveValidation);
    const syncToServer = useLifecycleStore((state) => state.syncToServer);

    if (!record) {
        return null;
    }

    const satelliteFollowUp =
        record.validation?.satelliteFollowUp ??
        buildDefaultFollowUp(new Date().toISOString());

    const evaluation = evaluateOverallValidation(record, satelliteFollowUp);

    return (
        <div className={styles.container}>
            {/* A. Validation Outcome & Before/After Comparison */}
            <BeforeAfterEvidence
                record={record}
                ground={evaluation.ground}
                evaluation={evaluation}
            />

            {/* B. Satellite Follow-Up Evidence (Left) + C. Reviewer Sign-Off (Right) */}
            <div className={styles.validationWorkspaceGrid}>
                <SatelliteFollowUpStatus
                    observations={satelliteFollowUp}
                    cutoffDateUtc={evaluation.cutoffDateUtc}
                />
                <ReviewerSignOffForm
                    record={record}
                    evaluation={evaluation}
                    satelliteFollowUp={satelliteFollowUp}
                    onSave={(validation) => {
                        saveValidation(validation);
                        void syncToServer();
                    }}
                />
            </div>
        </div>
    );
};

export default ValidationDashboard;
