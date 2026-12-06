import { ProvenanceBadge } from '@/components/atoms/ProvenanceBadge/ProvenanceBadge';
import type { LifecycleRecord } from '@/lifecycle';
import styles from './RepairSections.module.scss';

interface ImpactEstimatePanelProps {
    record: LifecycleRecord;
}

export function ImpactEstimatePanel({ record }: ImpactEstimatePanelProps) {
    const rateKgHr = record.indication?.emissionRateKgHr ?? null;
    const gwp100 = 28; // IPCC AR5 CH4 GWP100
    const co2eKgHr = rateKgHr !== null ? Number((rateKgHr * gwp100).toFixed(2)) : null;

    return (
        <section className={styles.card} aria-labelledby='impact-estimate-heading'>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <h2 id='impact-estimate-heading' className={styles.heading}>
                    Model Estimate: Observation Impact
                </h2>
                <ProvenanceBadge kind='model' />
            </div>
            <p className={styles.warningNotice}>
                <strong>Model estimate only:</strong> Single-observation rate is never scaled
                into annual totals, and no avoided methane is claimed before Validation.
            </p>
            <dl className={styles.dl}>
                <div>
                    <dt>Observed Rate (CH4)</dt>
                    <dd>{rateKgHr !== null ? `${rateKgHr} kg/hr` : 'Not provided'}</dd>
                </div>
                <div>
                    <dt>CO2e Rate (GWP100 = 28)</dt>
                    <dd>{co2eKgHr !== null ? `${co2eKgHr} kg CO2e/hr` : 'Not provided'}</dd>
                </div>
            </dl>
            <details className={styles.notice}>
                <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                    Technical assumptions & formula
                </summary>
                <p style={{ margin: '8px 0 0' }}>
                    Formula: CH4 (kg/hr) × 28 (IPCC AR5 GWP100). Single-observation basis;
                    never scaled to annual totals.
                </p>
            </details>
        </section>
    );
}
