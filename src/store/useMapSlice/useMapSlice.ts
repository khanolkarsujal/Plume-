import { shallow } from 'zustand/shallow';
import { createWithEqualityFn } from 'zustand/traditional';
import type { LngLatBounds } from 'maplibre-gl';

type MapStore = {
    bounds: LngLatBounds | null;
    zoom: number;
    setBounds: (bounds: LngLatBounds) => void;
    setZoom: (zoom: number) => void;
};

// TODO: Refactor to export actions as one object and state as individual objects
// sourceMarkers and clusterMarkers are update on map 'move' events which happen a lot
export const useMapSlice = createWithEqualityFn<MapStore>(
    set => ({
        // Currently we need these because the bounds aren't "reactive" but we can fix this later
        bounds: null,
        zoom: 1,
        setBounds: bounds => set(() => ({ bounds })),
        setZoom: zoom => set(() => ({ zoom }))
    }),
    shallow
);
