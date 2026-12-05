import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { InvestigationRunResponse } from '@/types/investigation.types';

const noopStorage: StateStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
};

export type ValidationDecision = 'close' | 'monitor' | 'reinspect';

export interface ValidationSignOff {
    reviewer: string;
    reviewDate: string;
    decision: ValidationDecision | null;
    nextCheckDate: string;
    notes: string;
}

export const EMPTY_SIGN_OFF: ValidationSignOff = {
    reviewer: '',
    reviewDate: '',
    decision: null,
    nextCheckDate: '',
    notes: '',
};

interface ValidationStoreState {
    /** handedOffAt of the repair record these values belong to. */
    recordKey: string | null;
    satelliteCheck: InvestigationRunResponse | null;
    satelliteCheckedAt: string | null;
    signOff: ValidationSignOff;
    bindToRecord: (key: string) => void;
    setSatelliteCheck: (result: InvestigationRunResponse | null) => void;
    updateSignOff: (patch: Partial<ValidationSignOff>) => void;
}

export const useValidationStore = create<ValidationStoreState>()(
    persist(
        set => ({
            recordKey: null,
            satelliteCheck: null,
            satelliteCheckedAt: null,
            signOff: EMPTY_SIGN_OFF,
            bindToRecord: key =>
                set(prev =>
                    prev.recordKey === key
                        ? prev
                        : { recordKey: key, satelliteCheck: null, satelliteCheckedAt: null, signOff: EMPTY_SIGN_OFF }
                ),
            setSatelliteCheck: satelliteCheck =>
                set({ satelliteCheck, satelliteCheckedAt: satelliteCheck ? new Date().toISOString() : null }),
            updateSignOff: patch => set(prev => ({ signOff: { ...prev.signOff, ...patch } })),
        }),
        {
            name: 'mpe-validation-store-v1',
            storage: createJSONStorage(() =>
                typeof window !== 'undefined' ? window.sessionStorage : noopStorage
            ),
        }
    )
);
