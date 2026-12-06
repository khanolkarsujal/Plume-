import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { LifecycleRecordSchema } from "@/types/apiSchemas";
import type {
  ConfirmationRecord,
  IndicationRecord,
  LifecycleRecord,
  RepairRecord,
  ValidationRecord,
} from "@/lifecycle";

export type PersistenceMode = "server_backed" | "temporary_draft_storage";

interface LifecycleState {
  record: LifecycleRecord | null;
  persistenceMode: PersistenceMode;
  lastSavedAtUtc: string | null;
  isSyncing: boolean;
  syncError: string | null;
  startIndication: (indication: IndicationRecord) => void;
  saveConfirmation: (confirmation: ConfirmationRecord) => void;
  saveRepair: (repair: RepairRecord) => void;
  saveValidation: (validation: ValidationRecord) => void;
  syncToServer: () => Promise<void>;
  loadFromServer: (id: string) => Promise<void>;
  clearDraft: () => void;
}

const DRAFT_STORAGE_KEY = "plume-lifecycle-temporary-draft-v1";

function createNowUtc(): string {
  return new Date().toISOString();
}

export const useLifecycleStore = create<LifecycleState>()(
  persist(
    (set, get) => ({
      record: null,
      persistenceMode: "temporary_draft_storage",
      lastSavedAtUtc: null,
      isSyncing: false,
      syncError: null,

      startIndication: (indication) => {
        const now = createNowUtc();
        const nextRecord: LifecycleRecord = {
          id: indication.plumeId,
          currentStage: "Indication",
          indication,
          confirmation: null,
          repair: null,
          validation: null,
          createdAtUtc: now,
          updatedAtUtc: now,
        };
        set({
          record: nextRecord,
          persistenceMode: "temporary_draft_storage",
          lastSavedAtUtc: now,
          syncError: null,
        });
      },

      saveConfirmation: (confirmation) => {
        const current = get().record;
        if (!current) return;
        const now = createNowUtc();
        set({
          record: {
            ...current,
            currentStage: "Confirmation",
            confirmation: { ...confirmation, savedAtUtc: now },
            updatedAtUtc: now,
          },
          persistenceMode: "temporary_draft_storage",
          lastSavedAtUtc: now,
        });
      },

      saveRepair: (repair) => {
        const current = get().record;
        if (!current) return;
        const now = createNowUtc();
        set({
          record: {
            ...current,
            currentStage: "Repair",
            repair: { ...repair, savedAtUtc: now },
            updatedAtUtc: now,
          },
          persistenceMode: "temporary_draft_storage",
          lastSavedAtUtc: now,
        });
      },

      saveValidation: (validation) => {
        const current = get().record;
        if (!current) return;
        const now = createNowUtc();
        set({
          record: {
            ...current,
            currentStage: "Validation",
            validation: { ...validation, savedAtUtc: now },
            updatedAtUtc: now,
          },
          persistenceMode: "temporary_draft_storage",
          lastSavedAtUtc: now,
        });
      },

      syncToServer: async () => {
        const current = get().record;
        if (!current) return;
        set({ isSyncing: true, syncError: null });
        try {
          const response = await fetch(
            `/api/lifecycle/${encodeURIComponent(current.id)}`,
            {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(current),
            },
          );
          if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
          }
          const parsed = LifecycleRecordSchema.safeParse(await response.json());
          if (!parsed.success) {
            throw new Error(
              "The lifecycle response was incomplete or invalid.",
            );
          }
          const saved = parsed.data as unknown as LifecycleRecord;
          set({
            record: saved,
            persistenceMode: "server_backed",
            lastSavedAtUtc: saved.updatedAtUtc,
            isSyncing: false,
            syncError: null,
          });
        } catch (error) {
          set({
            isSyncing: false,
            persistenceMode: "temporary_draft_storage",
            syncError:
              error instanceof Error
                ? error.message
                : "Failed to sync lifecycle record to server.",
          });
        }
      },

      loadFromServer: async (id: string) => {
        set({ isSyncing: true, syncError: null });
        try {
          const response = await fetch(
            `/api/lifecycle/${encodeURIComponent(id)}`,
          );
          if (!response.ok) {
            throw new Error(`Server returned ${response.status}`);
          }
          const parsed = LifecycleRecordSchema.safeParse(await response.json());
          if (!parsed.success) {
            throw new Error(
              "The lifecycle response was incomplete or invalid.",
            );
          }
          const loaded = parsed.data as unknown as LifecycleRecord;
          set({
            record: loaded,
            persistenceMode: "server_backed",
            lastSavedAtUtc: loaded.updatedAtUtc,
            isSyncing: false,
            syncError: null,
          });
        } catch (error) {
          set({
            isSyncing: false,
            syncError:
              error instanceof Error
                ? error.message
                : "Failed to load lifecycle record from server.",
          });
        }
      },

      clearDraft: () => {
        set({
          record: null,
          persistenceMode: "temporary_draft_storage",
          lastSavedAtUtc: null,
          syncError: null,
        });
      },
    }),
    {
      name: DRAFT_STORAGE_KEY,
      storage: createJSONStorage(() => sessionStorage),
      // Keep only structured lifecycle metadata in temporary draft storage; never store binary payloads.
      partialize: (state) => ({
        record: state.record,
        persistenceMode: state.persistenceMode,
        lastSavedAtUtc: state.lastSavedAtUtc,
      }),
    },
  ),
);
