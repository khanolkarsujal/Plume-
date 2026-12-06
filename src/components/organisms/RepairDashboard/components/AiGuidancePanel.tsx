import { useState } from 'react';
import type { LifecycleRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface AiGuidancePanelProps {
    record: LifecycleRecord;
}

interface AiGuidanceData {
    plainLanguageSummary: string;
    evidenceUsed: string[];
    missingInformation: string[];
    safetyCautions: string[];
    referencedSources: string[];
    guidanceOnlyNotice: string;
    generatedAtUtc: string;
}

export function AiGuidancePanel({ record }: AiGuidancePanelProps) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [guidance, setGuidance] = useState<AiGuidanceData | null>(null);

    const handleGenerate = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetch('/api/ai/guidance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plumeId: record.id,
                    stage: 'Repair',
                    equipment: record.repair?.equipment ?? null,
                    defect: record.repair?.defect ?? null,
                    emissionRateKgHr: record.indication?.emissionRateKgHr ?? null,
                    windSpeedMs: record.indication?.windSpeedMs ?? null,
                    confirmationOutcome: record.confirmation?.outcome ?? null,
                    notes: record.confirmation?.notes ?? null,
                    availableSources: ['Carbon Mapper', 'NASA EMIT', 'UNEP MARS'],
                }),
            });
            if (!response.ok) {
                const payload = (await response.json().catch(() => ({}))) as {
                    error?: string;
                };
                throw new Error(payload.error || `Server returned ${response.status}`);
            }
            const data = (await response.json()) as AiGuidanceData;
            setGuidance(data);
        } catch (err) {
            setError(
                err instanceof Error ? err.message : 'Failed to load AI guidance.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className={styles.card} aria-labelledby='ai-guidance-heading'>
            <h2 id='ai-guidance-heading' className={styles.heading}>
                Contextual AI Explanation (Server-Only)
            </h2>
            <p className={styles.notice}>
                Generated guidance only — never confirms a leak, changes stage, or
                replaces site safety procedures.
            </p>
            <div>
                <button
                    type='button'
                    className={styles.secondaryBtn}
                    onClick={handleGenerate}
                    disabled={loading}
                >
                    {loading ? 'Generating guidance...' : 'Generate AI Context Summary'}
                </button>
            </div>
            {error && (
                <p className={styles.errorBox} role='alert'>
                    {error}
                </p>
            )}
            {guidance && (
                <div className={styles.notice}>
                    <p>
                        <strong>Summary:</strong> {guidance.plainLanguageSummary}
                    </p>
                    <p>
                        <strong>Missing information:</strong>{' '}
                        {guidance.missingInformation.length > 0
                            ? guidance.missingInformation.join(', ')
                            : 'None'}
                    </p>
                    <p>
                        <strong>Safety cautions:</strong>{' '}
                        {guidance.safetyCautions.join(' ')}
                    </p>
                </div>
            )}
        </section>
    );
}
