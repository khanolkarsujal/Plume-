'use client';

import { MapBoxSourceFeature } from '@/types/api/source.types';
import { bbox } from '@turf/turf';
import { Geometry } from 'geojson';
import debounce from 'lodash.debounce';
import { useCallback, useRef, useState } from 'react';
import ReactGlMap from 'react-map-gl/maplibre';
import type { MapLayerMouseEvent } from 'mapbox-gl';
import type { MapRef, ViewStateChangeEvent } from 'react-map-gl/maplibre';
import { useMapLayersSlice } from '@/store/useMapLayersSlice/useMapLayersSlice';
import { useMapSlice } from '@/store/useMapSlice/useMapSlice';
import { usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { useSourceImages } from '@/store/usePlumeImageSlice/usePlumeImageSlice';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { useZoomToSource } from '@/hooks/useMapMovements';
import { AREA_MEASURE_IMAGE, DEFAULT_BOUNDS, MAP_STYLES_CONFIG } from '@/utils/globals';
import { ActivePlumeMarker } from './ActivePlumeMarker';
import { ActiveSourceLayer } from './ActiveSourceLayer';
import { DrawControl } from './DrawControl';
import { PlumeImageLayer } from './PlumeImageLayer';
import { SceneImageLayer } from './SceneImageLayer';
import { SceneLayer, useSceneClickHandler } from './SceneLayer';
import { SourceLayer } from './SourceLayer';
import { addActiveSourceMarkers } from './activeSourceMarkers';
import { useAutoOpenSourceList } from './organisms/Map/hooks/useAutoOpenSourceList';
import { useKeyboardControls } from './organisms/Map/hooks/useKeyboardControls';
import { useOpenSourceDetailsHandler } from './organisms/SourceDetails/useCloseSourceDetails';
import 'maplibre-gl/dist/maplibre-gl.css';

const MAP_MOVEMENT_DEBOUNCE_MS = 100;

export const NewMap = () => {
    const setHoveredPlumeId = useSourceDetailsSlice(state => state.setHoveredPlumeId);
    const activePlume = useSourceDetailsSlice(state => state.activePlume);
    const activePlumeUuid = activePlume?.id;
    const hoverPlumeId = useSourceDetailsSlice(state => state.hoveredPlumeId);
    const [hoverSceneId, setHoverSceneId] = useState<string>();
    const { setLeftPanel } = usePanelActions();
    const onOpenSourceDetail = useOpenSourceDetailsHandler();
    const onSceneClick = useSceneClickHandler();
    useSourceImages();
    useKeyboardControls();
    const zoomToSource = useZoomToSource();
    const autoOpenSourceListHandler = useAutoOpenSourceList();

    const [mapCursor, setMapCursor] = useState<string | undefined>(undefined);
    const mapRef = useRef<MapRef>(null);

    const setBounds = useMapSlice(state => state.setBounds);
    const setZoom = useMapSlice(state => state.setZoom);
    const debouncedSetBounds = debounce(setBounds, MAP_MOVEMENT_DEBOUNCE_MS);
    const activeBasemapKey = useMapLayersSlice(state => state.activeBasemap);
    const mapStyle = MAP_STYLES_CONFIG[activeBasemapKey].url;

    const handleSourceClick = useCallback(
        (sourceFeature: MapBoxSourceFeature) => {
            setHoveredPlumeId(null);
            setLeftPanel(null);
            onOpenSourceDetail(sourceFeature.properties.source_name);
            zoomToSource(sourceFeature.geometry.coordinates as [number, number]);
        },
        [setHoveredPlumeId, setLeftPanel, onOpenSourceDetail, zoomToSource]
    );

    const handleOnMapClick = useCallback(
        (e: any) => {
            const feature = getFirstFeatureFromMapEvent(e);
            if (feature === undefined) return;

            if (feature.layer.id === 'source-clusters-points-circles') {
                e.target.flyTo({ center: getGeometryCenterPoint(feature.geometry), zoom: e.target.getZoom() + 2 });
            } else if (feature.layer.id === 'not-clustered-source-icons' && isSourceFeature(feature)) {
                handleSourceClick(feature);
            } else if (feature.layer.id === 'scene-background-fill') {
                onSceneClick(e);
            } else {
                console.warn('Missing handler for feature', feature, e);
            }
        },
        [handleSourceClick, onSceneClick]
    );

    const handleOnMouseMove = useCallback(
        (e: any) => {
            const feature = getFirstFeatureFromMapEvent(e);

            if (feature === undefined) {
                setMapCursor(undefined);
                setHoveredPlumeId(null);
                setHoverSceneId(undefined);
                return;
            }

            setMapCursor('pointer');
            if (isSourceFeature(feature)) {
                const latestPlumeId = getLatestPlumeFromSourceFeature(feature);
                if (latestPlumeId) setHoveredPlumeId(latestPlumeId);
            } else if (isSceneFeature(feature)) {
                setHoverSceneId(`${feature.id}`);
            }
        },
        [setMapCursor, setHoveredPlumeId]
    );

    const handleOnMoveEnd = useCallback(
        (e: ViewStateChangeEvent) => {
            const nextZoom = e.target.getZoom();
            debouncedSetBounds(e.target.getBounds() as any);
            setZoom(nextZoom);
            autoOpenSourceListHandler(nextZoom);
        },
        [debouncedSetBounds, setZoom, autoOpenSourceListHandler]
    );

    const handleOnLoad = useCallback(
        (e: any) => {
            setBounds(e.target.getBounds());
            setZoom(e.target.getZoom());
            const target = e.target;
            if (!target.hasImage('label-bg')) {
                target.addImage('label-bg', AREA_MEASURE_IMAGE);
            }
            addActiveSourceMarkers(target);
        },
        [setBounds, setZoom]
    );

    const handleStyleData = useCallback(({ target }: any) => {
        const imageId = 'label-bg';
        if (!target.hasImage(imageId)) {
            target.addImage(imageId, AREA_MEASURE_IMAGE);
        }
        addActiveSourceMarkers(target);
    }, []);

    return (
        <ReactGlMap
            ref={mapRef}
            id='mainMap'
            hash
            cursor={mapCursor}
            initialViewState={{ bounds: DEFAULT_BOUNDS as any }}
            style={{ width: '100vw', height: '100vh' }}
            mapStyle={mapStyle as any}
            boxZoom={false}
            doubleClickZoom={false}
            dragRotate={false}
            touchPitch={false}
            touchZoomRotate={false}
            onClick={handleOnMapClick}
            onMouseMove={handleOnMouseMove}
            onMoveEnd={handleOnMoveEnd}
            onLoad={handleOnLoad}
            onMoveStart={debouncedSetBounds.cancel}
            onStyleData={handleStyleData}
            interactiveLayerIds={[
                'not-clustered-source-icons',
                'source-clusters-points-circles',
                'scene-background-fill'
            ]}
            attributionControl={false}
            minZoom={1}
        >
            <DrawControl map={mapRef.current} />
            <SceneLayer hoverSceneId={hoverSceneId} />
            <SceneImageLayer />
            <PlumeImageLayer plumeId={hoverPlumeId ?? undefined} plumeUuid={activePlumeUuid} />
            <SourceLayer />
            <ActiveSourceLayer />
            <ActivePlumeMarker plumeUuid={activePlumeUuid} />
        </ReactGlMap>
    );
};

const isSceneFeature = (feature: mapboxgl.MapboxGeoJSONFeature): boolean =>
    feature.layer.id === 'scene-background-fill';

const isSourceFeature = (feature: mapboxgl.MapboxGeoJSONFeature): feature is MapBoxSourceFeature => {
    return feature.properties?.source_name !== undefined;
};

const getLatestPlumeFromPlumeIds = (plumeIds: string[]) =>
    [...plumeIds].sort((a, b) => (a.slice(3, 18) > b.slice(3, 18) ? -1 : 1)).at(0);

const getLatestPlumeFromSourceFeature = (sourceFeature: MapBoxSourceFeature) => {
    try {
        const plumeIds = JSON.parse(sourceFeature.properties.plume_ids);
        return getLatestPlumeFromPlumeIds(plumeIds);
    } catch (e) {
        console.log('error in getLatestPlumeFromSourceFeature', e);
    }
};

const getFirstFeatureFromMapEvent = (e: MapLayerMouseEvent) => {
    if (e.features === undefined || e.features.length === 0) return;
    return e.features[0];
};

const getGeometryCenterPoint = (geometry: Geometry): [number, number] => {
    switch (geometry.type) {
        case 'Point':
            return [geometry.coordinates[0], geometry.coordinates[1]];
        case 'LineString':
        case 'Polygon':
            const [minLng, minLat, maxLng, maxLat] = bbox(geometry);
            return [(minLng + maxLng) / 2, (minLat + maxLat) / 2];
        default:
            throw Error(`Unsupported geometry type: ${geometry.type}`);
    }
};
