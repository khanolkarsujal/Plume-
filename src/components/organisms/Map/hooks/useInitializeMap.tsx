import maplibregl from 'maplibre-gl';
import { MutableRefObject, RefObject, useEffect } from 'react';
import type { LngLatBoundsLike, LngLatLike } from 'maplibre-gl';
import { MAPBOX_MINIMAP_STYLE } from '@/utils/globals';

type UseInitializeMapParams = {
    wrapperRef: RefObject<HTMLDivElement>;
    mapRef: MutableRefObject<maplibregl.Map | null>;
    coordinates?: LngLatLike;
    zoom?: number;
    interactive?: boolean;
    minZoom?: number;
    maxZoom?: number;
    renderWorldCopies?: boolean;
    dragRotate?: boolean;
    touchZoomRotate?: boolean;
    setMap?: (map: maplibregl.Map) => void;
    hash?: boolean;
    bounds?: LngLatBoundsLike;
};

export const useInitializeMap = ({
    wrapperRef,
    mapRef,
    coordinates,
    zoom,
    setMap,
    minZoom,
    maxZoom,
    interactive = true,
    renderWorldCopies = false,
    touchZoomRotate = false,
    dragRotate = false,
    hash,
    bounds
}: UseInitializeMapParams) => {
    useEffect(() => {
        if (!wrapperRef || !wrapperRef.current || mapRef.current) return;

        const options: maplibregl.MapOptions = {
            container: wrapperRef.current as HTMLDivElement,
            bounds,
            style: MAPBOX_MINIMAP_STYLE,
            interactive,
            dragRotate,
            touchZoomRotate,
            renderWorldCopies,
            attributionControl: false,
            hash
        };

        if (typeof coordinates !== 'undefined') {
            options['center'] = coordinates;
        }

        if (typeof zoom !== 'undefined') {
            options['zoom'] = zoom;
        }

        if (typeof maxZoom !== 'undefined') {
            options['maxZoom'] = maxZoom;
        }

        if (typeof minZoom !== 'undefined') {
            options['minZoom'] = minZoom;
        }

        mapRef.current = new maplibregl.Map(options);

        setMap && setMap(mapRef.current);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
};
