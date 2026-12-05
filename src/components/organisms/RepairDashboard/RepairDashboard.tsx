import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { useInvestigationStore } from '@/store/useInvestigationStore/useInvestigationStore';
import { useRepairStore } from '@/store/useRepairStore/useRepairStore';
import type {
    EquipmentType,
    LeakFound,
    MeasurementUnit,
    PhotoRecord,
    RepairHandoffToValidation,
    ResolvedStatus,
} from '@/types/repair.types';
import { computeImpactEstimate, ESTIMATE_CONSTANTS, parseNumber, toKgPerHour } from '@/utils/repair/repairEstimates';
import {
    COMMON_SAFETY,
    EQUIPMENT_OPTIONS,
    getRepairGuide,
    IEA_FINDINGS,
    IEA_SOURCES,
    MANUFACTURER_NOTE,
} from '@/utils/repair/repairKnowledge';
import { readPhoto } from '@/utils/repair/readPhoto';
import styles from './RepairDashboard.module.scss';

const MAX_PHOTOS = 6;
const UNIT_OPTIONS: MeasurementUnit[] = ['kg/hr', 'g/hr', 'scfh', 'ppmv'];

const fmtDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : 'Not recorded');
const fmtNum = (n: number | null, digits = 1) =>
    n === null ? 'Not available' : n.toLocaleString(undefined, { maximumFractionDigits: digits });

const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
    <label className={styles.field}>
        <span className={styles.fieldLabel}>{label}</span>
        {children}
        {hint && <span className={styles.hint}>{hint}</span>}
    </label>
);

const PhotoPicker = ({
    photos,
    onChange,
    inputLabel,
}: {
    photos: PhotoRecord[];
    onChange: (photos: PhotoRecord[]) => void;
    inputLabel: string;
}) => {
    const [error, setError] = useState<string | null>(null);

    const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        setError(null);
        const room = MAX_PHOTOS - photos.length;
        if (files.length > room) setError(`Up to ${MAX_PHOTOS} photos. Extra files were skipped.`);
        const added: PhotoRecord[] = [];
        for (const file of files.slice(0, Math.max(room, 0))) {
            try {
                added.push(await readPhoto(file));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'A photo could not be added.');
            }
        }
        if (added.length) onChange([...photos, ...added]);
    };

    return (
        <div className={styles.photoBlock}>
            <span className={styles.fieldLabel}>{inputLabel}</span>
            <input type='file' accept='image/*' multiple onChange={handleFiles} disabled={photos.length >= MAX_PHOTOS} />
            {error && <span className={styles.errorText}>{error}</span>}
            {photos.length > 0 && (
                <ul className={styles.photoGrid}>
                    {photos.map(p => (
                        <li key={p.id}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.dataUrl} alt={p.name} />
                            <button type='button' onClick={() => onChange(photos.filter(x => x.id !== p.id))}>
                                Remove
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

const RepairDashboard = () => {
    const router = useRouter();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);

    const repairPayload = useInvestigationStore(s => s.repairPayload);
    const inspection = useRepairStore(s => s.inspection);
    const postRepair = useRepairStore(s => s.postRepair);
    const estimateInputs = useRepairStore(s => s.estimateInputs);
    const bindToPlume = useRepairStore(s => s.bindToPlume);
    const updateInspection = useRepairStore(s => s.updateInspection);
    const updatePostRepair = useRepairStore(s => s.updatePostRepair);
    const updateEstimateInputs = useRepairStore(s => s.updateEstimateInputs);
    const setValidationPayload = useRepairStore(s => s.setValidationPayload);

    const plumeId = repairPayload?.selectedPlume.plumeId ?? null;
    useEffect(() => {
        if (plumeId) bindToPlume(plumeId);
    }, [plumeId, bindToPlume]);

    const satelliteRate = repairPayload?.selectedPlume.emissionRateKgHr ?? null;

    const estimate = useMemo(
        () =>
            computeImpactEstimate({
                inputs: estimateInputs,
                fieldValue: inspection.measurementValue,
                fieldUnit: inspection.measurementUnit,
                satelliteRateKgHr: satelliteRate,
            }),
        [estimateInputs, inspection.measurementValue, inspection.measurementUnit, satelliteRate]
    );

    if (!mounted) return <div className={styles.scrollHost} />;

    if (!repairPayload) {
        return (
            <div className={styles.scrollHost}>
                <div className={styles.emptyState}>
                    <h2>No plume selected</h2>
                    <p>
                        Complete the investigation on the Confirmation screen and choose &ldquo;Continue to
                        Repair&rdquo; to bring a plume here.
                    </p>
                    <Link href='/confirmation' className={styles.secondaryLink}>
                        Go to Confirmation
                    </Link>
                </div>
            </div>
        );
    }

    const plume = repairPayload.selectedPlume;
    const sourceList = [repairPayload.sources.nasaEmit, repairPayload.sources.unepMars, repairPayload.sources.cmHistorical];

    // Readiness: a specific repair is recommended only for a confirmed leak on identified equipment.
    const missing: string[] = [];
    if (inspection.leakFound === null) missing.push('whether a leak was found');
    if (inspection.leakFound === 'yes') {
        if (!inspection.equipmentType) missing.push('which equipment is leaking');
        if (!inspection.component.trim()) missing.push('the component or defect identified');
        if (!inspection.inspectionDate) missing.push('the inspection date');
        if (inspection.equipmentType === 'other' && !inspection.defect.trim()) {
            missing.push('a description of the confirmed defect');
        }
    }
    const leakConfirmed = inspection.leakFound === 'yes' && missing.length === 0 && inspection.equipmentType !== null;
    const guide = leakConfirmed && inspection.equipmentType ? getRepairGuide(inspection.equipmentType) : null;
    const isOther = inspection.equipmentType === 'other';

    const fieldNum = parseNumber(inspection.measurementValue);
    const postNum = parseNumber(postRepair.measurementValue);
    const preKg = fieldNum === null ? null : toKgPerHour(fieldNum, inspection.measurementUnit);
    const postKg = postNum === null ? null : toKgPerHour(postNum, postRepair.measurementUnit);
    const comparable =
        inspection.measurementUnit === postRepair.measurementUnit && fieldNum !== null && postNum !== null && fieldNum > 0;
    const changePct = comparable ? ((postNum! - fieldNum!) / fieldNum!) * 100 : null;
    const methodsDiffer =
        inspection.measurementMethod.trim() !== '' &&
        postRepair.measurementMethod.trim() !== '' &&
        inspection.measurementMethod.trim().toLowerCase() !== postRepair.measurementMethod.trim().toLowerCase();

    const canContinue = leakConfirmed && postRepair.measurementDate !== '' && postRepair.resolved !== null;
    const continueHint = !leakConfirmed
        ? 'Enter confirmed field inspection findings first.'
        : 'Enter the post-repair measurement date and whether the leak appears resolved.';

    const handleContinue = () => {
        if (!canContinue || !guide) return;
        const payload: RepairHandoffToValidation = {
            plume,
            plumeDetectionDate: plume.timestamp,
            satelliteEvidence: repairPayload.conclusion,
            inspection,
            recommendedOptionTitle: guide.optionTitle,
            estimateInputs,
            estimate: {
                preRepairRateKgHr: estimate.rateKgHr,
                preRepairRateBasis: estimate.rateBasis,
                annualMethaneReducedTonnes: estimate.annualMethaneReducedTonnes,
                annualCo2eReducedTonnes: estimate.annualCo2eReducedTonnes,
                annualGasValueUsd: estimate.annualGasValueUsd,
                paybackMonths: estimate.paybackMonths,
            },
            postRepair,
            handedOffAt: new Date().toISOString(),
        };
        setValidationPayload(payload);
        router.push('/validation');
    };

    return (
        <div className={styles.scrollHost}>
            <div className={styles.container}>
                {/* Context carried from Screen 2 */}
                <section className={styles.section}>
                    <div className={styles.eyebrow}>Stage 3 · Repair</div>
                    <h1 className={styles.title}>Plume {plume.plumeId}</h1>
                    <dl className={styles.facts}>
                        <div>
                            <dt>Location</dt>
                            <dd>
                                {plume.locationLabel || 'Not recorded'}
                                <br />
                                <span className={styles.mono}>
                                    {plume.latitude.toFixed(5)}, {plume.longitude.toFixed(5)}
                                </span>
                            </dd>
                        </div>
                        <div>
                            <dt>Original detection</dt>
                            <dd>
                                {fmtDate(plume.timestamp)} · {plume.instrumentLabel}
                            </dd>
                        </div>
                        <div>
                            <dt>Satellite emission rate</dt>
                            <dd>
                                {satelliteRate !== null ? `${Math.round(satelliteRate).toLocaleString()} kg/hr` : 'Not quantified'}
                                {plume.emissionUncertaintyKgHr !== null &&
                                    satelliteRate !== null &&
                                    ` ± ${Math.round(plume.emissionUncertaintyKgHr).toLocaleString()}`}
                            </dd>
                        </div>
                    </dl>
                    <ul className={styles.evidenceList}>
                        {sourceList.map(src => (
                            <li key={src.sourceKey}>
                                <strong>{src.title}:</strong> {src.status}
                                {src.summaryObservationDate && ` (observed ${fmtDate(src.summaryObservationDate)})`}
                            </li>
                        ))}
                    </ul>
                    <p className={styles.note}>
                        Satellite data helps locate and prioritise the area. It does not identify the leaking component. The
                        repair recommendation below is based only on what the field team confirms.
                    </p>
                </section>

                {/* Section 1 */}
                <section className={styles.section}>
                    <div>
                        <div className={styles.eyebrow}>Section 1</div>
                        <h2 className={styles.sectionTitle}>Confirmed Problem</h2>
                        <p className={styles.subText}>Enter the findings from the field inspection.</p>
                    </div>

                    <fieldset className={styles.fieldset}>
                        <legend>Was a leak found?</legend>
                        <div className={styles.radioRow}>
                            {(
                                [
                                    ['yes', 'Yes'],
                                    ['no', 'No'],
                                    ['not_determined', 'Inspection not conclusive'],
                                ] as [LeakFound, string][]
                            ).map(([value, label]) => (
                                <label key={value}>
                                    <input
                                        type='radio'
                                        name='leakFound'
                                        checked={inspection.leakFound === value}
                                        onChange={() => updateInspection({ leakFound: value })}
                                    />{' '}
                                    {label}
                                </label>
                            ))}
                        </div>
                    </fieldset>

                    {inspection.leakFound === 'yes' && (
                        <>
                            <div className={styles.grid}>
                                <Field label='Leaking equipment'>
                                    <select
                                        value={inspection.equipmentType ?? ''}
                                        onChange={e =>
                                            updateInspection({
                                                equipmentType: (e.target.value || null) as EquipmentType | null,
                                            })
                                        }
                                    >
                                        <option value=''>Select equipment</option>
                                        {EQUIPMENT_OPTIONS.map(o => (
                                            <option key={o.value} value={o.value}>
                                                {o.label}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label='Component or defect identified' hint='For example: stem packing, flange gasket, rod packing, thief hatch seal.'>
                                    <input
                                        type='text'
                                        value={inspection.component}
                                        onChange={e => updateInspection({ component: e.target.value })}
                                    />
                                </Field>
                                <Field label='Inspection date'>
                                    <input
                                        type='date'
                                        value={inspection.inspectionDate}
                                        onChange={e => updateInspection({ inspectionDate: e.target.value })}
                                    />
                                </Field>
                                <Field label='Technician'>
                                    <input
                                        type='text'
                                        value={inspection.technician}
                                        onChange={e => updateInspection({ technician: e.target.value })}
                                    />
                                </Field>
                            </div>
                            <Field
                                label={isOther ? 'Confirmed defect description (required)' : 'Defect description'}
                            >
                                <textarea
                                    rows={2}
                                    value={inspection.defect}
                                    onChange={e => updateInspection({ defect: e.target.value })}
                                />
                            </Field>
                            <div className={styles.grid}>
                                <Field label='Measured methane (if available)'>
                                    <input
                                        type='number'
                                        min='0'
                                        step='any'
                                        value={inspection.measurementValue}
                                        onChange={e => updateInspection({ measurementValue: e.target.value })}
                                    />
                                </Field>
                                <Field label='Unit' hint='ppmv is a screening reading and cannot be used for the estimate.'>
                                    <select
                                        value={inspection.measurementUnit}
                                        onChange={e =>
                                            updateInspection({ measurementUnit: e.target.value as MeasurementUnit })
                                        }
                                    >
                                        {UNIT_OPTIONS.map(u => (
                                            <option key={u} value={u}>
                                                {u}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label='Measurement method' hint='For example: OGI camera, high-flow sampler, Method 21 analyzer.'>
                                    <input
                                        type='text'
                                        value={inspection.measurementMethod}
                                        onChange={e => updateInspection({ measurementMethod: e.target.value })}
                                    />
                                </Field>
                            </div>
                        </>
                    )}

                    {inspection.leakFound !== null && (
                        <>
                            <Field label='Field notes'>
                                <textarea
                                    rows={3}
                                    value={inspection.notes}
                                    onChange={e => updateInspection({ notes: e.target.value })}
                                />
                            </Field>
                            <PhotoPicker
                                inputLabel='Inspection photos'
                                photos={inspection.photos}
                                onChange={photos => updateInspection({ photos })}
                            />
                        </>
                    )}

                    {inspection.leakFound === null && (
                        <div className={styles.callout}>
                            More information is needed. Complete the field inspection and enter whether a leak was found.
                        </div>
                    )}
                    {inspection.leakFound === 'no' && (
                        <div className={styles.callout}>
                            The inspection found no leak, so no repair is recommended. Record notes and photos above. Consider a repeat inspection, because the leak may be intermittent or the plume source may be nearby (detected {fmtDate(plume.timestamp)}).
                        </div>
                    )}
                    {inspection.leakFound === 'not_determined' && (
                        <div className={styles.callout}>
                            The equipment or cause has not been identified. More information is needed before a repair can be
                            recommended. No diagnosis is made from satellite data.
                        </div>
                    )}
                    {inspection.leakFound === 'yes' && missing.length > 0 && (
                        <div className={styles.callout}>More information is needed: {missing.join('; ')}.</div>
                    )}
                </section>

                {guide && (
                    <>
                        {/* Section 2 */}
                        <section className={styles.section}>
                            <div>
                                <div className={styles.eyebrow}>Section 2</div>
                                <h2 className={styles.sectionTitle}>Recommended Solution</h2>
                            </div>
                            <div className={styles.highlight}>
                                <strong>{guide.optionTitle}</strong>
                                <p>{guide.whySuitable}</p>
                            </div>
                            <h3 className={styles.h3}>Supporting technical references</h3>
                            <ul className={styles.refList}>
                                {guide.references.map(ref => (
                                    <li key={ref.url}>
                                        <a href={ref.url} target='_blank' rel='noopener noreferrer'>
                                            {ref.label}
                                        </a>
                                        <span className={styles.hint}>{ref.scope}</span>
                                    </li>
                                ))}
                            </ul>
                            <h3 className={styles.h3}>IEA evidence</h3>
                            <p className={styles.note}>
                                IEA material supports the choice of abatement approach. It does not diagnose this leak or give a
                                site repair instruction. {guide.iea}
                            </p>
                            <ul className={styles.refList}>
                                {IEA_FINDINGS.map(f => (
                                    <li key={f.statement}>
                                        {f.statement}{' '}
                                        <a href={f.url} target='_blank' rel='noopener noreferrer'>
                                            {f.source}
                                        </a>
                                    </li>
                                ))}
                            </ul>
                        </section>

                        {/* Section 3 */}
                        <section className={styles.section}>
                            <div>
                                <div className={styles.eyebrow}>Section 3</div>
                                <h2 className={styles.sectionTitle}>Step-by-Step Repair Guidance</h2>
                                <p className={styles.subText}>
                                    Decision support for qualified maintenance personnel. {MANUFACTURER_NOTE} These steps are a
                                    general checklist, not site-specific instructions.
                                </p>
                            </div>
                            <div className={styles.safety}>
                                <strong>Safety requirements</strong>
                                <ul>
                                    {COMMON_SAFETY.map(s => (
                                        <li key={s}>{s}</li>
                                    ))}
                                </ul>
                            </div>
                            <div className={styles.columns}>
                                <div>
                                    <h3 className={styles.h3}>1. What to inspect</h3>
                                    <ul>
                                        {guide.inspect.map(s => (
                                            <li key={s}>{s}</li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h3 className={styles.h3}>2. Repair or replacement action</h3>
                                    <ul>
                                        {guide.actions.map(s => (
                                            <li key={s}>{s}</li>
                                        ))}
                                    </ul>
                                </div>
                                <div>
                                    <h3 className={styles.h3}>Tools and materials</h3>
                                    <ul>
                                        {guide.toolsAndMaterials.map(s => (
                                            <li key={s}>{s}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                            <div className={styles.callout}>
                                <strong>Stop and request specialist assessment if:</strong>
                                <ul>
                                    {guide.specialistTriggers.map(s => (
                                        <li key={s}>{s}</li>
                                    ))}
                                </ul>
                            </div>
                        </section>

                        {/* Section 4 */}
                        <section className={styles.section}>
                            <div>
                                <div className={styles.eyebrow}>Section 4</div>
                                <h2 className={styles.sectionTitle}>Estimated Cost and Impact</h2>
                                <p className={styles.subText}>
                                    All values below are calculated from the numbers you enter. They are estimates for planning,
                                    not a quotation or a guaranteed outcome.
                                </p>
                            </div>
                            <div className={styles.grid}>
                                <Field label='Repair cost (USD)' hint='Enter your own quote or budget. No cost is assumed.'>
                                    <input
                                        type='number'
                                        min='0'
                                        step='any'
                                        value={estimateInputs.repairCostUsd}
                                        onChange={e => updateEstimateInputs({ repairCostUsd: e.target.value })}
                                    />
                                </Field>
                                <Field label='Gas value (USD per MMBtu)' hint='Your own gas price. No price is assumed.'>
                                    <input
                                        type='number'
                                        min='0'
                                        step='any'
                                        value={estimateInputs.gasPriceUsdPerMmbtu}
                                        onChange={e => updateEstimateInputs({ gasPriceUsdPerMmbtu: e.target.value })}
                                    />
                                </Field>
                                <Field label='Leak hours per year' hint='Assumption. 8,760 means the leak runs all year.'>
                                    <input
                                        type='number'
                                        min='0'
                                        max='8784'
                                        step='any'
                                        value={estimateInputs.leakHoursPerYear}
                                        onChange={e => updateEstimateInputs({ leakHoursPerYear: e.target.value })}
                                    />
                                </Field>
                                <Field label='Expected reduction (%)' hint='Assumption. Share of the measured leak the repair removes.'>
                                    <input
                                        type='number'
                                        min='0'
                                        max='100'
                                        step='any'
                                        value={estimateInputs.expectedReductionPct}
                                        onChange={e => updateEstimateInputs({ expectedReductionPct: e.target.value })}
                                    />
                                </Field>
                                <Field label='Leak rate used'>
                                    <select
                                        value={estimateInputs.rateBasis}
                                        onChange={e =>
                                            updateEstimateInputs({ rateBasis: e.target.value as 'field' | 'satellite' })
                                        }
                                    >
                                        <option value='field'>Field measurement (preferred)</option>
                                        <option value='satellite'>Satellite rate (high uncertainty)</option>
                                    </select>
                                </Field>
                            </div>

                            {estimate.missing.length > 0 && (
                                <div className={styles.callout}>Needed for the methane estimate: {estimate.missing.join('; ')}.</div>
                            )}
                            {estimate.rateBasis === 'satellite' && (
                                <div className={styles.callout}>
                                    The satellite rate is a single snapshot with an uncertainty
                                    {plume.emissionUncertaintyKgHr !== null &&
                                        ` of ±${Math.round(plume.emissionUncertaintyKgHr).toLocaleString()} kg/hr`}
                                    . The leak may not have run at that rate all year. Use a field measurement when you have one.
                                </div>
                            )}

                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Item</th>
                                        <th>Estimate</th>
                                        <th>How it is derived</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td>Leak rate used</td>
                                        <td>{estimate.rateKgHr === null ? 'Not available' : `${fmtNum(estimate.rateKgHr, 3)} kg/hr`}</td>
                                        <td>
                                            {estimate.rateBasis === 'field'
                                                ? `Field measurement converted to kg/hr (scfh × ${ESTIMATE_CONSTANTS.kgPerScf} kg/scf, assumption).`
                                                : estimate.rateBasis === 'satellite'
                                                  ? 'Satellite rate from Screen 2.'
                                                  : 'Needs a rate.'}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Methane reduced per year</td>
                                        <td>
                                            {estimate.annualMethaneReducedTonnes === null
                                                ? 'Not available'
                                                : `${fmtNum(estimate.annualMethaneReducedTonnes, 2)} t CH4`}
                                        </td>
                                        <td>Rate × leak hours × expected reduction. Calculation.</td>
                                    </tr>
                                    <tr>
                                        <td>CO2-equivalent per year</td>
                                        <td>
                                            {estimate.annualCo2eReducedTonnes === null
                                                ? 'Not available'
                                                : `${fmtNum(estimate.annualCo2eReducedTonnes, 1)} t CO2e`}
                                        </td>
                                        <td>
                                            Methane × {ESTIMATE_CONSTANTS.gwp100} (100-year GWP, IPCC AR6, the value IEA used in Global
                                            Methane Tracker 2025). Calculation.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Recovered gas value per year</td>
                                        <td>
                                            {estimate.annualGasValueUsd === null
                                                ? 'Enter a gas price'
                                                : `USD ${fmtNum(estimate.annualGasValueUsd, 0)}`}
                                        </td>
                                        <td>
                                            {fmtNum(estimate.annualGasMmbtu, 1)} MMBtu ({ESTIMATE_CONSTANTS.mmbtuPerKgMethane} MMBtu per
                                            kg methane, assumption) × your gas price. Assumes the leaked gas could be recovered.
                                        </td>
                                    </tr>
                                    <tr>
                                        <td>Estimated repair cost</td>
                                        <td>
                                            {parseNumber(estimateInputs.repairCostUsd) === null
                                                ? 'Enter a cost'
                                                : `USD ${fmtNum(parseNumber(estimateInputs.repairCostUsd), 0)}`}
                                        </td>
                                        <td>Your input. No cost is taken from IEA data.</td>
                                    </tr>
                                    <tr>
                                        <td>Simple payback</td>
                                        <td>
                                            {estimate.paybackMonths === null
                                                ? 'Needs cost and gas price'
                                                : `${fmtNum(estimate.paybackMonths, 1)} months`}
                                        </td>
                                        <td>Repair cost ÷ annual gas value. Excludes labour downtime, carbon value and penalties.</td>
                                    </tr>
                                </tbody>
                            </table>
                            <p className={styles.note}>
                                IEA does not provide a cost for this specific repair. IEA cost-effectiveness data by technology
                                and country is in the{' '}
                                <a href={IEA_SOURCES[0].url} target='_blank' rel='noopener noreferrer'>
                                    Methane Abatement Model
                                </a>
                                . Check it for your segment and country before comparing options.
                            </p>
                        </section>

                        {/* Section 5 */}
                        <section className={styles.section}>
                            <div>
                                <div className={styles.eyebrow}>Section 5</div>
                                <h2 className={styles.sectionTitle}>Post-Repair Check</h2>
                                <p className={styles.subText}>
                                    Re-measure the repaired equipment from the ground, using the same method and unit as the
                                    pre-repair measurement where possible.
                                </p>
                            </div>
                            <h3 className={styles.h3}>Suitable methods for {guide.equipmentLabel.toLowerCase()}</h3>
                            <ul>
                                {guide.postRepairMethods.map(s => (
                                    <li key={s}>{s}</li>
                                ))}
                            </ul>
                            <p className={styles.note}>
                                Method 21 screening readings locate and classify leaks. They are not a mass emission rate. Use a
                                quantified method if you want to compare kg/hr before and after.
                            </p>

                            <div className={styles.grid}>
                                <Field label='Post-repair methane measurement'>
                                    <input
                                        type='number'
                                        min='0'
                                        step='any'
                                        value={postRepair.measurementValue}
                                        onChange={e => updatePostRepair({ measurementValue: e.target.value })}
                                    />
                                </Field>
                                <Field label='Unit'>
                                    <select
                                        value={postRepair.measurementUnit}
                                        onChange={e => updatePostRepair({ measurementUnit: e.target.value as MeasurementUnit })}
                                    >
                                        {UNIT_OPTIONS.map(u => (
                                            <option key={u} value={u}>
                                                {u}
                                            </option>
                                        ))}
                                    </select>
                                </Field>
                                <Field label='Measurement method'>
                                    <input
                                        type='text'
                                        value={postRepair.measurementMethod}
                                        onChange={e => updatePostRepair({ measurementMethod: e.target.value })}
                                    />
                                </Field>
                                <Field label='Measurement date'>
                                    <input
                                        type='date'
                                        value={postRepair.measurementDate}
                                        onChange={e => updatePostRepair({ measurementDate: e.target.value })}
                                    />
                                </Field>
                            </div>

                            <fieldset className={styles.fieldset}>
                                <legend>Does the leak appear resolved?</legend>
                                <div className={styles.radioRow}>
                                    {(
                                        [
                                            ['yes', 'Yes'],
                                            ['partial', 'Partly'],
                                            ['no', 'No'],
                                        ] as [ResolvedStatus, string][]
                                    ).map(([value, label]) => (
                                        <label key={value}>
                                            <input
                                                type='radio'
                                                name='resolved'
                                                checked={postRepair.resolved === value}
                                                onChange={() => updatePostRepair({ resolved: value })}
                                            />{' '}
                                            {label}
                                        </label>
                                    ))}
                                </div>
                            </fieldset>

                            {changePct !== null && (
                                <div className={styles.highlight}>
                                    Change from the field measurement: <strong>{fmtNum(changePct, 1)}%</strong> (
                                    {inspection.measurementValue} to {postRepair.measurementValue} {postRepair.measurementUnit}).
                                    {methodsDiffer && ' The two methods differ, so treat this comparison with caution.'}
                                </div>
                            )}
                            {postKg !== null && preKg !== null && !comparable && (
                                <p className={styles.note}>
                                    Before and after are in different units. Screen 4 will receive both values as recorded.
                                </p>
                            )}

                            <Field label='Post-repair notes'>
                                <textarea
                                    rows={3}
                                    value={postRepair.notes}
                                    onChange={e => updatePostRepair({ notes: e.target.value })}
                                />
                            </Field>
                            <PhotoPicker
                                inputLabel='Post-repair photos'
                                photos={postRepair.photos}
                                onChange={photos => updatePostRepair({ photos })}
                            />
                        </section>
                    </>
                )}

                <div className={styles.footer}>
                    <Link href='/confirmation' className={styles.secondaryLink}>
                        ← Back to Confirmation
                    </Link>
                    <div className={styles.footerRight}>
                        {!canContinue && <span className={styles.hint}>{continueHint}</span>}
                        <button type='button' className={styles.primaryButton} disabled={!canContinue} onClick={handleContinue}>
                            Continue to Validation
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RepairDashboard;
