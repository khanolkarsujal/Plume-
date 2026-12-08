import type { EstimateInputs, MeasurementUnit } from '@/types/repair.types';

/**
 * Physical constants and conversion assumptions used by the repair estimate.
 * None of these are IEA figures except where `source` says so.
 */
export const ESTIMATE_CONSTANTS = {
    /** Methane density at about 15 C and 1 atm, 0.0192 kg per standard cubic foot. */
    kgPerScf: 0.0192,
    /** Higher heating value of methane, 55.5 MJ/kg, divided by 1055.06 MJ/MMBtu. */
    mmbtuPerKgMethane: 0.0526,
    /** 100-year global warming potential of methane (IPCC AR6), as used by IEA in its Global Methane Tracker 2025. */
    gwp100: 30,
} as const;

export const parseNumber = (value: string): number | null => {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const n = Number(trimmed);
    return Number.isFinite(n) && n >= 0 ? n : null;
};

/** Convert a measurement to kg/hr. Returns null for units that are not mass or volume rates (ppmv). */
export const toKgPerHour = (value: number, unit: MeasurementUnit): number | null => {
    switch (unit) {
        case 'kg/hr':
            return value;
        case 'g/hr':
            return value / 1000;
        case 'scfh':
            return value * ESTIMATE_CONSTANTS.kgPerScf;
        default:
            return null;
    }
};

export interface ImpactEstimate {
    rateKgHr: number | null;
    rateBasis: 'field' | 'satellite' | null;
    missing: string[];
    annualMethaneReducedTonnes: number | null;
    annualCo2eReducedTonnes: number | null;
    annualGasMmbtu: number | null;
    annualGasValueUsd: number | null;
    paybackMonths: number | null;
}

export const computeImpactEstimate = (args: {
    inputs: EstimateInputs;
    fieldValue: string;
    fieldUnit: MeasurementUnit;
    satelliteRateKgHr: number | null;
}): ImpactEstimate => {
    const { inputs, fieldValue, fieldUnit, satelliteRateKgHr } = args;
    const missing: string[] = [];

    let rateKgHr: number | null = null;
    if (inputs.rateBasis === 'field') {
        const parsed = parseNumber(fieldValue);
        if (parsed === null) missing.push('field methane measurement');
        else {
            rateKgHr = toKgPerHour(parsed, fieldUnit);
            if (rateKgHr === null) {
                missing.push('field measurement as a rate (kg/hr, g/hr or scfh); ppmv is a screening value and cannot be converted');
            }
        }
    } else {
        rateKgHr = satelliteRateKgHr;
        if (rateKgHr === null) missing.push('satellite emission rate (not quantified for this plume)');
    }

    const hours = parseNumber(inputs.leakHoursPerYear);
    const pct = parseNumber(inputs.expectedReductionPct);
    if (hours === null) missing.push('leak hours per year');
    if (pct === null || pct > 100) missing.push('expected reduction (0 to 100%)');

    let annualMethaneReducedTonnes: number | null = null;
    if (rateKgHr !== null && hours !== null && pct !== null && pct <= 100) {
        annualMethaneReducedTonnes = (rateKgHr * hours * (pct / 100)) / 1000;
    }
    const annualCo2eReducedTonnes =
        annualMethaneReducedTonnes === null ? null : annualMethaneReducedTonnes * ESTIMATE_CONSTANTS.gwp100;

    const annualGasMmbtu =
        annualMethaneReducedTonnes === null
            ? null
            : annualMethaneReducedTonnes * 1000 * ESTIMATE_CONSTANTS.mmbtuPerKgMethane;

    const price = parseNumber(inputs.gasPriceUsdPerMmbtu);
    const annualGasValueUsd = annualGasMmbtu !== null && price !== null ? annualGasMmbtu * price : null;

    const cost = parseNumber(inputs.repairCostUsd);
    const paybackMonths =
        annualGasValueUsd !== null && annualGasValueUsd > 0 && cost !== null
            ? (cost / annualGasValueUsd) * 12
            : null;

    return {
        rateKgHr,
        rateBasis: rateKgHr === null ? null : inputs.rateBasis,
        missing,
        annualMethaneReducedTonnes,
        annualCo2eReducedTonnes,
        annualGasMmbtu,
        annualGasValueUsd,
        paybackMonths,
    };
};
