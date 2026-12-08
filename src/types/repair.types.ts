import type { InvestigationTransferPayload } from '@/types/investigation.types';

export type LeakFound = 'yes' | 'no' | 'not_determined';

export type EquipmentType =
    | 'valve'
    | 'pipe_connection'
    | 'compressor_seal'
    | 'tank'
    | 'other';

export type MeasurementUnit = 'kg/hr' | 'g/hr' | 'scfh' | 'ppmv';

export type ResolvedStatus = 'yes' | 'partial' | 'no';

export interface PhotoRecord {
    id: string;
    name: string;
    /** Downscaled JPEG data URL, kept small so it fits in sessionStorage. */
    dataUrl: string;
}

export interface FieldInspection {
    leakFound: LeakFound | null;
    equipmentType: EquipmentType | null;
    /** Free text. Required for "other"; names the confirmed component or defect. */
    component: string;
    defect: string;
    measurementValue: string;
    measurementUnit: MeasurementUnit;
    measurementMethod: string;
    inspectionDate: string;
    technician: string;
    notes: string;
    photos: PhotoRecord[];
}

export interface PostRepairRecord {
    measurementValue: string;
    measurementUnit: MeasurementUnit;
    measurementMethod: string;
    measurementDate: string;
    resolved: ResolvedStatus | null;
    notes: string;
    photos: PhotoRecord[];
}

export interface EstimateInputs {
    /** Quoted or budgeted repair cost, entered by the user. */
    repairCostUsd: string;
    /** Gas price the company values recovered gas at, entered by the user. */
    gasPriceUsdPerMmbtu: string;
    /** Hours per year the leak is assumed to continue if left unrepaired. */
    leakHoursPerYear: string;
    /** Share of the measured leak the repair is expected to remove. */
    expectedReductionPct: string;
    /** Which rate the estimate uses. Satellite is a fallback with high uncertainty. */
    rateBasis: 'field' | 'satellite';
}

export interface RepairHandoffToValidation {
    plume: InvestigationTransferPayload['selectedPlume'];
    plumeDetectionDate: string;
    satelliteEvidence: InvestigationTransferPayload['conclusion'];
    inspection: FieldInspection;
    recommendedOptionTitle: string;
    estimateInputs: EstimateInputs;
    estimate: {
        preRepairRateKgHr: number | null;
        preRepairRateBasis: 'field' | 'satellite' | null;
        annualMethaneReducedTonnes: number | null;
        annualCo2eReducedTonnes: number | null;
        annualGasValueUsd: number | null;
        paybackMonths: number | null;
    };
    postRepair: PostRepairRecord;
    handedOffAt: string;
}
