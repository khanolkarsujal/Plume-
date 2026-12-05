import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
    EstimateInputs,
    FieldInspection,
    PostRepairRecord,
    RepairHandoffToValidation,
} from '@/types/repair.types';

const noopStorage: StateStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
};

export const EMPTY_INSPECTION: FieldInspection = {
    leakFound: null,
    equipmentType: null,
    component: '',
    defect: '',
    measurementValue: '',
    measurementUnit: 'kg/hr',
    measurementMethod: '',
    inspectionDate: '',
    technician: '',
    notes: '',
    photos: [],
};

export const EMPTY_POST_REPAIR: PostRepairRecord = {
    measurementValue: '',
    measurementUnit: 'kg/hr',
    measurementMethod: '',
    measurementDate: '',
    resolved: null,
    notes: '',
    photos: [],
};

export const DEFAULT_ESTIMATE_INPUTS: EstimateInputs = {
    repairCostUsd: '',
    gasPriceUsdPerMmbtu: '',
    leakHoursPerYear: '8760',
    expectedReductionPct: '100',
    rateBasis: 'field',
};

interface RepairStoreState {
    /** Plume the records below belong to. Records reset when a different plume arrives. */
    plumeId: string | null;
    inspection: FieldInspection;
    postRepair: PostRepairRecord;
    estimateInputs: EstimateInputs;
    validationPayload: RepairHandoffToValidation | null;
    bindToPlume: (plumeId: string) => void;
    updateInspection: (patch: Partial<FieldInspection>) => void;
    updatePostRepair: (patch: Partial<PostRepairRecord>) => void;
    updateEstimateInputs: (patch: Partial<EstimateInputs>) => void;
    setValidationPayload: (payload: RepairHandoffToValidation | null) => void;
    reset: () => void;
}

export const useRepairStore = create<RepairStoreState>()(
    persist(
        set => ({
            plumeId: null,
            inspection: EMPTY_INSPECTION,
            postRepair: EMPTY_POST_REPAIR,
            estimateInputs: DEFAULT_ESTIMATE_INPUTS,
            validationPayload: null,
            bindToPlume: plumeId =>
                set(prev =>
                    prev.plumeId === plumeId
                        ? prev
                        : {
                              plumeId,
                              inspection: EMPTY_INSPECTION,
                              postRepair: EMPTY_POST_REPAIR,
                              estimateInputs: DEFAULT_ESTIMATE_INPUTS,
                              validationPayload: null,
                          }
                ),
            updateInspection: patch => set(prev => ({ inspection: { ...prev.inspection, ...patch } })),
            updatePostRepair: patch => set(prev => ({ postRepair: { ...prev.postRepair, ...patch } })),
            updateEstimateInputs: patch =>
                set(prev => ({ estimateInputs: { ...prev.estimateInputs, ...patch } })),
            setValidationPayload: validationPayload => set({ validationPayload }),
            reset: () =>
                set({
                    plumeId: null,
                    inspection: EMPTY_INSPECTION,
                    postRepair: EMPTY_POST_REPAIR,
                    estimateInputs: DEFAULT_ESTIMATE_INPUTS,
                    validationPayload: null,
                }),
        }),
        {
            name: 'mpe-repair-store-v1',
            storage: createJSONStorage(() =>
                typeof window !== 'undefined' ? window.sessionStorage : noopStorage
            ),
        }
    )
);
