import { useEffect, useMemo } from 'react';
import { Layer, Source } from 'react-map-gl/maplibre';
import type { RasterLayerSpecification } from 'maplibre-gl';
import { useMapLayersSlice } from '@/store/useMapLayersSlice/useMapLayersSlice';
import { useMapSlice } from '@/store/useMapSlice/useMapSlice';
import { usePlumeImageDictionary, useAddPlumeImages } from '@/store/usePlumeImageSlice/usePlumeImageSlice';
import { useSourcesInView } from '@/hooks/useSourceData';
import { usePortalQueryParams } from '@/utils/usePortalQueryParams';
import { AnchorLayer } from './AnchorLayer';
import { getLatestPlumeFromPlumeIds } from './organisms/SourceDetails/SourceDetails.utils';
import { useSourceByNameData } from './organisms/Map/hooks/useSourceByNameData';

const IMAGE_ANCHOR_ID = 'plume-image-anchor-layer';
const PLUME_DISPLAY_MIN_ZOOM = 10;
const MAX_VISIBLE_AUTO_PLUMES = 24;

type PlumeOverlayItem = {
    id: string;
    url: string;
    coordinates: [[number, number], [number, number], [number, number], [number, number]];
};

// Renders plume heatmap rasters directly when zoomed close enough to plumes,
// as well as for hovered plumes and SourceDetails selected plumes.
type PlumeImageLayerProps = {
    plumeId: string | undefined;
    plumeUuid: string | undefined;
};

export const PlumeImageLayer = ({ plumeId, plumeUuid }: PlumeImageLayerProps) => {
    const [{ details: currentSourceId }] = usePortalQueryParams();
    const { data: selectedSourceData } = useSourceByNameData(currentSourceId ?? null);
    const plumesOpacity = useMapLayersSlice(state => state.plumesOpacity);
    const zoom = useMapSlice(state => state.zoom);
    const { data: sourcesInView } = useSourcesInView();

    const plumeImagePaint: RasterLayerSpecification['paint'] = useMemo(
        () => ({ 'raster-resampling': 'nearest', 'raster-opacity': plumesOpacity }),
        [plumesOpacity]
    );

    const plumeImageDictionary = usePlumeImageDictionary();
    const addPlumeImages = useAddPlumeImages();

    const visibleLatestPlumeIds = useMemo(() => {
        if (zoom < PLUME_DISPLAY_MIN_ZOOM || !sourcesInView?.features?.length) return [];

        const selectedSourcePlumeIds = new Set(selectedSourceData?.plumes?.map(p => p.plume_id) ?? []);
        const ids: string[] = [];

        for (const feature of sourcesInView.features) {
            if (ids.length >= MAX_VISIBLE_AUTO_PLUMES) break;
            const rawIds = feature.properties?.plume_ids;
            const parsedIds = Array.isArray(rawIds)
                ? rawIds
                : typeof rawIds === 'string'
                  ? (JSON.parse(rawIds) as string[])
                  : [];
            const latest = getLatestPlumeFromPlumeIds(parsedIds);
            if (!latest) continue;
            if (typeof plumeUuid === 'string' && selectedSourcePlumeIds.has(latest)) continue;
            ids.push(latest);
        }

        return ids;
    }, [zoom, sourcesInView, selectedSourceData, plumeUuid]);

    useEffect(() => {
        const toAdd = [...visibleLatestPlumeIds];
        if (plumeId && !toAdd.includes(plumeId)) toAdd.push(plumeId);
        if (toAdd.length > 0) addPlumeImages(toAdd);
    }, [visibleLatestPlumeIds, plumeId, addPlumeImages]);

    const plumeOverlays = useMemo<PlumeOverlayItem[]>(() => {
        const overlays: PlumeOverlayItem[] = [];
        const seen = new Set<string>();

        const pushFromDict = (id: string) => {
            if (seen.has(id)) return;
            const entry = plumeImageDictionary[id];
            if (entry === undefined || typeof entry === 'string' || entry.bounds === null) return;
            seen.add(id);
            overlays.push({
                id,
                url: entry.url,
                coordinates: plumeBoundsToCoordinates(entry.bounds)
            });
        };

        for (const id of visibleLatestPlumeIds) {
            pushFromDict(id);
        }

        if (typeof plumeId === 'string') {
            pushFromDict(plumeId);
        }

        if (typeof plumeUuid === 'string' && selectedSourceData !== undefined && Array.isArray(selectedSourceData.plumes)) {
            const plume = selectedSourceData.plumes.find(p => p.id === plumeUuid);
            if (plume !== undefined && plume.plume_bounds !== null && !seen.has(plume.plume_id)) {
                seen.add(plume.plume_id);
                overlays.push({
                    id: plume.id,
                    url: plume.plume_png,
                    coordinates: plumeBoundsToCoordinates(plume.plume_bounds)
                });
            }
        }

        return overlays;
    }, [visibleLatestPlumeIds, plumeId, plumeUuid, plumeImageDictionary, selectedSourceData]);

    return (
        <>
            <AnchorLayer id={IMAGE_ANCHOR_ID} />
            {plumeOverlays.map(({ id, url, coordinates }) => (
                <Source key={id} id={`plume-src-${id}`} type='image' url={url} coordinates={coordinates}>
                    <Layer
                        id={`plume-lyr-${id}`}
                        type='raster'
                        paint={plumeImagePaint}
                        beforeId={IMAGE_ANCHOR_ID}
                    />
                </Source>
            ))}
        </>
    );
};

const plumeBoundsToCoordinates = (
    bounds: [number, number, number, number]
): [[number, number], [number, number], [number, number], [number, number]] => {
    const [west, south, east, north] = bounds;

    // https://docs.mapbox.com/style-spec/reference/sources/#image
    // top left, top right, bottom right, bottom left
    return [
        [west, north],
        [east, north],
        [east, south],
        [west, south]
    ];
};
