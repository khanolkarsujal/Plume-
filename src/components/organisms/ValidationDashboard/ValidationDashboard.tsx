import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useInvestigationStore } from '@/store/useInvestigationStore/useInvestigationStore';
import { useRepairStore } from '@/store/useRepairStore/useRepairStore';
import { useValidationStore, type ValidationDecision } from '@/store/useValidationStore/useValidationStore';
import type { InvestigationRunResponse } from '@/types/investigation.types';
import { EQUIPMENT_OPTIONS } from '@/utils/repair/repairKnowledge';
import {
    evaluateGround,
    evaluateSatellite,
    overallOutcome,
    type GroundVerdict,
    type OverallOutcome,
} from '@/utils/validation/validationRules';
import styles from './ValidationDashboard.module.scss';

const fmtDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : 'Not recorded');
const fmtNum = (n: number | null, digits = 1) =>
    n === null ? 'Not available' : n.toLocaleString(undefined, { maximumFractionDigits: digits });

const GROUND_LABEL: Record<GroundVerdict, string> = {
    resolved: 'Resolved',
    reduced: 'Reduced, not resolved',
    not_reduced: 'Not reduced',
    inconsistent: 'Inconsistent, re-measure',
    insufficient: 'Insufficient data',
};

const OUTCOME_CLASS: Record<OverallOutcome, string> = {
    verified: styles.good,
    partly_verified: styles.warn,
    not_verified: styles.bad,
    needs_data: styles.neutral,
};

const OUTCOME_LABEL: Record<OverallOutcome, string> = {
    verified: 'Verified',
    partly_verified: 'Partly verified',
    not_verified: 'Not verified',
    needs_data: 'Needs data',
};

const DECISIONS: [ValidationDecision, string][] = [
    ['close', 'Close leak record'],
    ['monitor', 'Keep open and monitor'],
    ['reinspect', 'Send back for re-inspection'],
];

const ValidationDashboard = () => {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const payload = useRepairStore(s => s.validationPayload);
    const searchRadiusKm = useInvestigationStore(s => s.searchRadiusKm);
    const recordKey = useValidationStore(s => s.recordKey);
    const bindToRecord = useValidationStore(s => s.bindToRecord);
    const satelliteCheck = useValidationStore(s => s.satelliteCheck);
    const satelliteCheckedAt = useValidationStore(s => s.satelliteCheckedAt);
    const setSatelliteCheck = useValidationStore(s => s.setSatelliteCheck);
    const signOff = useValidationStore(s => s.signOff);
    const updateSignOff = useValidationStore(s => s.updateSignOff);

    const [checking, setChecking] = useState(false);
    const [checkError, setCheckError] = useState<string | null>(null);

    useEffect(() => {
        if (payload) bindToRecord(payload.handedOffAt);
    }, [payload, bindToRecord]);

    const bound = payload !== null && recordKey === payload.handedOffAt;
    const ground = useMemo(() => (payload ? evaluateGround(payload.inspection, payload.postRepair) : null), [payload]);
    const sat = useMemo(
        () => evaluateSatellite(bound ? satelliteCheck : null, payload?.postRepair.measurementDate ?? ''),
        [bound, satelliteCheck, payload]
    );
    const overall = ground ? overallOutcome(ground, sat) : null;

    if (!mounted) return <div className={styles.scrollHost} />;

    if (!payload || !ground || !overall) {
        return (
            <div className={styles.scrollHost}>
                <div className={styles.emptyState}>
                    <h2>No repair record yet</h2>
                    <p>
                        Record the repair and the post-repair measurement on the Repair screen, then choose &ldquo;Continue to
                        Validation&rdquo;.
                    </p>
                    <Link href='/repair' className={styles.secondaryLink}>
                        Go to Repair
                    </Link>
                </div>
            </div>
        );
    }

    const { plume, inspection, postRepair, estimate } = payload;
    const equipmentLabel =
        EQUIPMENT_OPTIONS.find(o => o.value === inspection.equipmentType)?.label ?? 'Not recorded';
    const repairDate = postRepair.measurementDate;

    const runSatelliteCheck = async () => {
        setChecking(true);
        setCheckError(null);
        try {
            const res = await fetch('/api/investigate/run', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    lat: plume.latitude,
                    lon: plume.longitude,
                    radiusKm: searchRadiusKm,
                    timestamp: `${repairDate}T23:59:59Z`,
                    plumeId: plume.plumeId,
                    sourceName: plume.sourceName,
                    instrumentCode: plume.instrumentCode,
                }),
            });
            if (!res.ok) {
                const body = await res.json().catch(() => null);
                throw new Error(body?.error ?? `Request failed (HTTP ${res.status})`);
            }
            setSatelliteCheck((await res.json()) as InvestigationRunResponse);
        } catch (err) {
            setCheckError(err instanceof Error ? err.message : 'Satellite check failed.');
        } finally {
            setChecking(false);
        }
    };

    const closingUnverified = signOff.decision === 'close' && overall.outcome !== 'verified';
    const canExport =
        signOff.decision !== null &&
        signOff.reviewer.trim() !== '' &&
        signOff.reviewDate !== '' &&
        (!closingUnverified || signOff.notes.trim() !== '');

    const exportReport = () => {
        const report = {
            reportType: 'Methane leak repair validation',
            generatedAt: new Date().toISOString(),
            plume: {
                plumeId: plume.plumeId,
                latitude: plume.latitude,
                longitude: plume.longitude,
                detectionDate: payload.plumeDetectionDate,
                satelliteEmissionRateKgHr: plume.emissionRateKgHr,
                satelliteEvidence: payload.satelliteEvidence.outcome,
            },
            confirmedProblem: {
                equipment: equipmentLabel,
                component: inspection.component,
                defect: inspection.defect,
                inspectionDate: inspection.inspectionDate,
                technician: inspection.technician,
                measurement: inspection.measurementValue
                    ? `${inspection.measurementValue} ${inspection.measurementUnit}`
                    : null,
                method: inspection.measurementMethod,
                notes: inspection.notes,
                photoCount: inspection.photos.length,
            },
            repair: { recommendedOption: payload.recommendedOptionTitle, estimate },
            postRepair: {
                measurementDate: postRepair.measurementDate,
                measurement: postRepair.measurementValue
                    ? `${postRepair.measurementValue} ${postRepair.measurementUnit}`
                    : null,
                method: postRepair.measurementMethod,
                technicianSaysResolved: postRepair.resolved,
                notes: postRepair.notes,
                photoCount: postRepair.photos.length,
            },
            validation: {
                groundVerdict: ground.verdict,
                groundBasis: ground.basis,
                changePct: ground.changePct,
                groundNotes: ground.notes,
                satelliteVerdict: sat.verdict,
                satelliteCheckedAt,
                satelliteSearchRadiusKm: searchRadiusKm,
                satelliteDetectionsAfterRepair: sat.afterRepair.map(o => ({
                    source: o.sourceLabel,
                    date: o.observationDate,
                    distanceKm: o.distanceKm,
                    emissionRateKgHr: o.emissionRateKgHr,
                    url: o.sourceRecordUrl,
                })),
                overallOutcome: overall.outcome,
                headline: overall.headline,
                recommendation: overall.recommendation,
            },
            signOff,
        };
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `validation-${plume.plumeId}-${signOff.reviewDate || 'draft'}.json`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className={styles.scrollHost}>
            <div className={styles.container}>
                {/* Overall result */}
                <section className={`${styles.section} ${styles.outcome} ${OUTCOME_CLASS[overall.outcome]}`}>
                    <div className={styles.eyebrow}>Stage 4 · Validation · Plume {plume.plumeId}</div>
                    <div className={styles.outcomeRow}>
                        <span className={styles.badge}>{OUTCOME_LABEL[overall.outcome]}</span>
                        <h1 className={styles.title}>{overall.headline}</h1>
                    </div>
                    <p className={styles.subText}>
                        <strong>Next step:</strong> {overall.recommendation}
                    </p>
                </section>

                {/* Section 1 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 1</div>
                        <h2 className={styles.sectionTitle}>Repair Summary</h2>
                    </div>
                    <dl className={styles.facts}>
                        <div>
                            <dt>Location</dt>
                            <dd className={styles.mono}>
                                {plume.latitude.toFixed(5)}, {plume.longitude.toFixed(5)}
                            </dd>
                        </div>
                        <div>
                            <dt>Original satellite detection</dt>
                            <dd>
                                {fmtDate(payload.plumeDetectionDate)} ·{' '}
                                {plume.emissionRateKgHr !== null
                                    ? `${Math.round(plume.emissionRateKgHr).toLocaleString()} kg/hr`
                                    : 'Rate not quantified'}
                            </dd>
                        </div>
                        <div>
                            <dt>Confirmed problem</dt>
                            <dd>
                                {equipmentLabel}: {inspection.component}
                                {inspection.defect && ` (${inspection.defect})`}
                            </dd>
                        </div>
                        <div>
                            <dt>Repair</dt>
                            <dd>{payload.recommendedOptionTitle}</dd>
                        </div>
                        <div>
                            <dt>Inspection date</dt>
                            <dd>{fmtDate(inspection.inspectionDate)}</dd>
                        </div>
                        <div>
                            <dt>Post-repair check date</dt>
                            <dd>{fmtDate(repairDate)}</dd>
                        </div>
                    </dl>
                </section>

                {/* Section 2 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 2</div>
                        <h2 className={styles.sectionTitle}>Ground-Level Check</h2>
                        <p className={styles.subText}>
                            The main evidence. It compares the field measurement before the repair with the measurement after
                            it.
                        </p>
                    </div>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th />
                                <th>Before repair</th>
                                <th>After repair</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td>Measurement</td>
                                <td>
                                    {inspection.measurementValue
                                        ? `${inspection.measurementValue} ${inspection.measurementUnit}`
                                        : 'Not recorded'}
                                </td>
                                <td>
                                    {postRepair.measurementValue
                                        ? `${postRepair.measurementValue} ${postRepair.measurementUnit}`
                                        : 'Not recorded'}
                                </td>
                            </tr>
                            <tr>
                                <td>Method</td>
                                <td>{inspection.measurementMethod || 'Not recorded'}</td>
                                <td>{postRepair.measurementMethod || 'Not recorded'}</td>
                            </tr>
                            <tr>
                                <td>Date</td>
                                <td>{fmtDate(inspection.inspectionDate)}</td>
                                <td>{fmtDate(postRepair.measurementDate)}</td>
                            </tr>
                            <tr>
                                <td>Photos</td>
                                <td>{inspection.photos.length}</td>
                                <td>{postRepair.photos.length}</td>
                            </tr>
                        </tbody>
                    </table>
                    <div className={styles.resultRow}>
                        <div>
                            <span className={styles.fieldLabel}>Result</span>
                            <strong>{GROUND_LABEL[ground.verdict]}</strong>
                        </div>
                        <div>
                            <span className={styles.fieldLabel}>Change</span>
                            <strong>{ground.changePct === null ? 'Not calculable' : `${fmtNum(ground.changePct)}%`}</strong>
                        </div>
                        <div>
                            <span className={styles.fieldLabel}>Basis</span>
                            <strong>
                                {ground.basis === 'measured'
                                    ? 'Measured comparison'
                                    : ground.basis === 'technician_report'
                                      ? 'Technician assessment'
                                      : 'None'}
                            </strong>
                        </div>
                        <div>
                            <span className={styles.fieldLabel}>Technician says resolved</span>
                            <strong>{postRepair.resolved ?? 'Not recorded'}</strong>
                        </div>
                    </div>
                    {ground.notes.length > 0 && (
                        <ul className={styles.notesList}>
                            {ground.notes.map(n => (
                                <li key={n}>{n}</li>
                            ))}
                        </ul>
                    )}
                    {(inspection.photos.length > 0 || postRepair.photos.length > 0) && (
                        <div className={styles.photoCompare}>
                            {[
                                ['Before', inspection.photos],
                                ['After', postRepair.photos],
                            ].map(([label, photos]) => (
                                <div key={label as string}>
                                    <span className={styles.fieldLabel}>{label as string}</span>
                                    <div className={styles.photoRow}>
                                        {(photos as typeof inspection.photos).map(p => (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img key={p.id} src={p.dataUrl} alt={p.name} />
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    {postRepair.notes && (
                        <p className={styles.subText}>
                            <strong>Post-repair notes:</strong> {postRepair.notes}
                        </p>
                    )}
                </section>

                {/* Section 3 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 3</div>
                        <h2 className={styles.sectionTitle}>Satellite Follow-Up</h2>
                        <p className={styles.subText}>
                            Searches NASA EMIT, UNEP MARS and Carbon Mapper for plumes within {searchRadiusKm} km dated after{' '}
                            {fmtDate(repairDate)}. Supporting evidence only.
                        </p>
                    </div>
                    <div className={styles.controls}>
                        <button
                            type='button'
                            className={styles.secondaryButton}
                            onClick={runSatelliteCheck}
                            disabled={checking || !repairDate}
                        >
                            {checking ? 'Checking…' : satelliteCheck && bound ? 'Check again' : 'Check satellite data'}
                        </button>
                        {satelliteCheckedAt && bound && (
                            <span className={styles.hint}>Last checked {satelliteCheckedAt.slice(0, 16).replace('T', ' ')} UTC</span>
                        )}
                    </div>
                    {checkError && <div className={styles.callout}>Satellite check failed: {checkError}</div>}

                    {sat.verdict === 'detected_after_repair' && (
                        <div className={`${styles.callout} ${styles.bad}`}>
                            {sat.afterRepair.length} plume detection{sat.afterRepair.length > 1 ? 's' : ''} recorded after the
                            repair. Check the distance: a detection may come from another source nearby.
                        </div>
                    )}
                    {sat.verdict === 'no_detection_after_repair' && (
                        <div className={styles.callout}>
                            No plume detections were found after the repair. This does not prove the leak stopped. Satellites
                            pass over a site only on some days, clouds block views, and small leaks fall below detection
                            limits. Latest observation on record in this area: {fmtDate(sat.latestObservationDate)}.
                        </div>
                    )}
                    {sat.verdict === 'no_data' && (
                        <div className={styles.callout}>
                            The satellite sources returned no usable data. Rely on the ground-level check.
                        </div>
                    )}

                    {sat.afterRepair.length > 0 && (
                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Source</th>
                                    <th>Distance</th>
                                    <th>Emission rate</th>
                                    <th>Before repair (satellite)</th>
                                    <th>Record</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sat.afterRepair.map(o => (
                                    <tr key={o.id}>
                                        <td>{fmtDate(o.observationDate)}</td>
                                        <td>{o.sourceLabel}</td>
                                        <td>{fmtNum(o.distanceKm, 2)} km</td>
                                        <td>
                                            {o.emissionRateKgHr === null ? 'Not quantified' : `${fmtNum(o.emissionRateKgHr, 0)} kg/hr`}
                                        </td>
                                        <td>
                                            {plume.emissionRateKgHr === null
                                                ? 'Not quantified'
                                                : `${fmtNum(plume.emissionRateKgHr, 0)} kg/hr`}
                                        </td>
                                        <td>
                                            <a href={o.sourceRecordUrl} target='_blank' rel='noopener noreferrer'>
                                                Open
                                            </a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}

                    {sat.sourceStatuses.length > 0 && (
                        <ul className={styles.notesList}>
                            {sat.sourceStatuses.map(s => (
                                <li key={s.title}>
                                    <strong>{s.title}:</strong> {s.status}. {s.reason}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                {/* Section 4 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 4</div>
                        <h2 className={styles.sectionTitle}>Impact Estimate</h2>
                        <p className={styles.subText}>
                            Carried from the Repair screen. These are planning estimates from your inputs, not measured
                            savings.
                        </p>
                    </div>
                    <dl className={styles.facts}>
                        <div>
                            <dt>Leak rate used</dt>
                            <dd>
                                {estimate.preRepairRateKgHr === null
                                    ? 'Not available'
                                    : `${fmtNum(estimate.preRepairRateKgHr, 3)} kg/hr (${estimate.preRepairRateBasis})`}
                            </dd>
                        </div>
                        <div>
                            <dt>Methane reduced per year</dt>
                            <dd>
                                {estimate.annualMethaneReducedTonnes === null
                                    ? 'Not available'
                                    : `${fmtNum(estimate.annualMethaneReducedTonnes, 2)} t CH4`}
                            </dd>
                        </div>
                        <div>
                            <dt>CO2-equivalent per year</dt>
                            <dd>
                                {estimate.annualCo2eReducedTonnes === null
                                    ? 'Not available'
                                    : `${fmtNum(estimate.annualCo2eReducedTonnes, 1)} t CO2e`}
                            </dd>
                        </div>
                        <div>
                            <dt>Gas value per year</dt>
                            <dd>
                                {estimate.annualGasValueUsd === null ? 'Not available' : `USD ${fmtNum(estimate.annualGasValueUsd, 0)}`}
                            </dd>
                        </div>
                        <div>
                            <dt>Payback</dt>
                            <dd>{estimate.paybackMonths === null ? 'Not available' : `${fmtNum(estimate.paybackMonths)} months`}</dd>
                        </div>
                    </dl>
                    {ground.verdict !== 'resolved' && (
                        <p className={styles.hint}>
                            The estimate assumed the repair removes {payload.estimateInputs.expectedReductionPct}% of the leak.
                            The ground check does not confirm that yet.
                        </p>
                    )}
                </section>

                {/* Section 5 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 5</div>
                        <h2 className={styles.sectionTitle}>Sign-Off</h2>
                    </div>
                    <div className={styles.grid}>
                        <label className={styles.field}>
                            <span className={styles.fieldLabel}>Reviewer</span>
                            <input
                                type='text'
                                value={signOff.reviewer}
                                onChange={e => updateSignOff({ reviewer: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span className={styles.fieldLabel}>Review date</span>
                            <input
                                type='date'
                                value={signOff.reviewDate}
                                onChange={e => updateSignOff({ reviewDate: e.target.value })}
                            />
                        </label>
                        <label className={styles.field}>
                            <span className={styles.fieldLabel}>Next check date (optional)</span>
                            <input
                                type='date'
                                value={signOff.nextCheckDate}
                                onChange={e => updateSignOff({ nextCheckDate: e.target.value })}
                            />
                        </label>
                    </div>
                    <fieldset className={styles.fieldset}>
                        <legend>Decision</legend>
                        <div className={styles.radioRow}>
                            {DECISIONS.map(([value, label]) => (
                                <label key={value}>
                                    <input
                                        type='radio'
                                        name='decision'
                                        checked={signOff.decision === value}
                                        onChange={() => updateSignOff({ decision: value })}
                                    />{' '}
                                    {label}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    {closingUnverified && (
                        <div className={styles.callout}>
                            The validation result is &ldquo;{OUTCOME_LABEL[overall.outcome]}&rdquo;. Add a note explaining why
                            the record is being closed.
                        </div>
                    )}
                    <label className={styles.field}>
                        <span className={styles.fieldLabel}>Notes</span>
                        <textarea rows={3} value={signOff.notes} onChange={e => updateSignOff({ notes: e.target.value })} />
                    </label>
                </section>

                <div className={styles.footer}>
                    <Link href='/repair' className={styles.secondaryLink}>
                        ← Back to Repair
                    </Link>
                    <div className={styles.footerRight}>
                        {!canExport && (
                            <span className={styles.hint}>
                                {closingUnverified && signOff.reviewer && signOff.reviewDate
                                    ? 'Add a note explaining the closure.'
                                    : 'Enter reviewer, review date and a decision.'}
                            </span>
                        )}
                        <button type='button' className={styles.primaryButton} disabled={!canExport} onClick={exportReport}>
                            Download Validation Report
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ValidationDashboard;
