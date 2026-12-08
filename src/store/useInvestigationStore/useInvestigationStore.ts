import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type {
    InvestigationRunResponse,
    InvestigationTransferPayload,
    SelectedPlumeContext,
} from '@/types/investigation.types';

const noopStorage: StateStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
};

interface InvestigationStoreState {
    selectedPlume: SelectedPlumeContext | null;
    searchRadiusKm: number;
    investigationResult: InvestigationRunResponse | null;
    repairPayload: InvestigationTransferPayload | null;
    setSelectedPlume: (plume: SelectedPlumeContext | null) => void;
    setSearchRadiusKm: (radiusKm: number) => void;
    setInvestigationResult: (result: InvestigationRunResponse | null) => void;
    setRepairPayload: (payload: InvestigationTransferPayload | null) => void;
    clearInvestigation: () => void;
}

export const useInvestigationStore = create<InvestigationStoreState>()(
    persist(
        set => ({
            selectedPlume: null,
            searchRadiusKm: 5,
            investigationResult: null,
            repairPayload: null,
            setSelectedPlume: selectedPlume =>
                set(prev => ({
                    selectedPlume,
                    investigationResult:
                        prev.selectedPlume?.plumeId === selectedPlume?.plumeId
                            ? prev.investigationResult
                            : null,
                })),
            setSearchRadiusKm: searchRadiusKm => set({ searchRadiusKm }),
            setInvestigationResult: investigationResult => set({ investigationResult }),
            setRepairPayload: repairPayload => set({ repairPayload }),
            clearInvestigation: () =>
                set({
                    selectedPlume: null,
                    investigationResult: null,
                    repairPayload: null,
                }),
        }),
        {
            name: 'mpe-investigation-store-v1',
            storage: createJSONStorage(() =>
                typeof window !== 'undefined' ? window.sessionStorage : noopStorage
            ),
        }
    )
);
