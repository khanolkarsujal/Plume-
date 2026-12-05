import type {
    FillLayerSpecification,
    LineLayerSpecification,
    MapGeoJSONFeature,
    MapLayerMouseEvent
} from 'maplibre-gl';
import { useCallback, useEffect, useState } from 'react';
import { Layer, Source } from 'react-map-gl/maplibre';
import { useCoverageStoreActions, useShowScenes } from '@/store/useCoverageStore/useCoverageStore';
import { useMapLayersSlice } from '@/store/useMapLayersSlice/useMapLayersSlice';
import { usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { API_BASE_URL } from '@/utils/config';
import { MAP_STYLES_CONFIG } from '@/utils/globals';

type SceneLayerProps = {
    hoverSceneId?: string;
};

export const SceneLayer = ({ hoverSceneId }: SceneLayerProps) => {
    const [origin, setOrigin] = useState('');
    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    const showScenes = useShowScenes();
    const activeBasemapKey = useMapLayersSlice(state => state.activeBasemap);
    const sceneFillColor = MAP_STYLES_CONFIG[activeBasemapKey].color;
    const sceneOpacity = MAP_STYLES_CONFIG[activeBasemapKey].opacity;

    const sceneFillPaint: FillLayerSpecification['paint'] = {
        'fill-color': sceneFillColor,
        'fill-opacity': ['case', ['==', ['id'], hoverSceneId ?? ''], sceneOpacity / 5, sceneOpacity / 10]
    };

    const sceneOutlinePaint: LineLayerSpecification['paint'] = {
        'line-color': sceneFillColor,
        'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], sceneOpacity * 1.25, sceneOpacity],
        'line-width': 1
    };

    const sceneVisibilityLayout = { visibility: showScenes ? ('visible' as const) : ('none' as const) };
    const sceneOutlineLayout: LineLayerSpecification['layout'] = {
        'line-join': 'round',
        'line-cap': 'round',
        ...sceneVisibilityLayout
    };

    if (!origin) return null;

    const apiBase = API_BASE_URL.startsWith('http') ? API_BASE_URL : `${origin}${API_BASE_URL}`;

    return (
        <Source type='vector' tiles={[`${apiBase}/layers/scenes/{z}/{x}/{y}.mvt`]} promoteId='scene_id'>
            <Layer
                id='scene-background-fill'
                type='fill'
                source-layer='scenes'
                paint={sceneFillPaint}
                layout={sceneVisibilityLayout}
            />
            <Layer
                id='scene-outline'
                type='line'
                source-layer='scenes'
                paint={sceneOutlinePaint}
                layout={sceneOutlineLayout}
            />
        </Source>
    );
};

type SceneFeatureProperties = {
    instrument: string;
    scene_id: string;
    scene_uuid: string;
    timestamp: string;
};

type SourceFeature = MapGeoJSONFeature & { properties: SceneFeatureProperties };

const isSceneFeature = (feature: MapGeoJSONFeature): feature is SourceFeature =>
    feature.layer.id === 'scene-background-fill';

export const useSceneClickHandler = () => {
    const { setCurrentScenes } = useCoverageStoreActions();
    const { setLeftPanel } = usePanelActions();

    return useCallback(
        ({ features }: MapLayerMouseEvent) => {
            if (features === undefined) return;

            setLeftPanel('scene-list');
            const dataFeatures = features.filter(isSceneFeature).map(feature => feature.properties);
            setCurrentScenes(dataFeatures);
        },
        [setCurrentScenes, setLeftPanel]
    );
};
