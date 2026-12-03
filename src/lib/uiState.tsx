import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { DATA_STATUS_META } from './api';
import type { DataStatusMeta, DetectionFilters } from './types';

export const DEFAULT_FILTERS: DetectionFilters = {
  dateFrom: '',
  dateTo: '',
  region: 'All',
  sector: 'All',
  instrument: 'All',
  sortBy: 'observed_desc',
};

interface UiContextValue {
  filters: DetectionFilters;
  setFilters: React.Dispatch<React.SetStateAction<DetectionFilters>>;
  clearFilters: () => void;
  hoveredDetectionId: string | null;
  setHoveredDetectionId: (id: string | null) => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  dismissToast: () => void;
  dataStatus: DataStatusMeta;
}

const UiStateContext = createContext<UiContextValue | null>(null);

export function UiStateProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<DetectionFilters>(DEFAULT_FILTERS);
  const [hoveredDetectionId, setHoveredDetectionId] = useState<string | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  const dismissToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  return (
    <UiStateContext.Provider
      value={{
        filters,
        setFilters,
        clearFilters,
        hoveredDetectionId,
        setHoveredDetectionId,
        toastMessage,
        showToast,
        dismissToast,
        dataStatus: DATA_STATUS_META,
      }}
    >
      {children}
    </UiStateContext.Provider>
  );
}

export function useUiState(): UiContextValue {
  const ctx = useContext(UiStateContext);
  if (!ctx) {
    throw new Error('useUiState must be used within UiStateProvider');
  }
  return ctx;
}
