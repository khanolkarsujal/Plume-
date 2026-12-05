import { useEffect, useState } from 'react';
import { Layer, Source } from 'react-map-gl/maplibre';
import { useMapLayersSlice } from '@/store/useMapLayersSlice/useMapLayersSlice';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { API_BASE_URL } from '@/utils/config';
import { AnchorLayer } from './AnchorLayer';

const SCENE_IMAGE_ANCHOR_ID = 'scene-image-anchor-layer';

export const SceneImageLayer = () => {
    const [origin, setOrigin] = useState('');
    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    const activeOverlay = useMapLayersSlice(state => state.activeOverlay);
    const overlayOpacity = useMapLayersSlice(state => state.overlayOpacity);
    const activePlume = useSourceDetailsSlice(state => state.activePlume);
    const sceneUuid = activePlume?.sceneID;

    const apiBase = API_BASE_URL.startsWith('http') ? API_BASE_URL : `${origin}${API_BASE_URL}`;

    return (
        <>
            <AnchorLayer id={SCENE_IMAGE_ANCHOR_ID} />
            {origin && sceneUuid && activeOverlay !== '' && (
                <Source
                    key={sceneUuid}
                    type='raster'
                    tiles={[`${apiBase}/layers/scene/${sceneUuid}/${activeOverlay}/{z}/{x}/{y}.png`]}
                >
                    <Layer
                        type='raster'
                        paint={{ 'raster-opacity': overlayOpacity }}
                        beforeId={SCENE_IMAGE_ANCHOR_ID}
                    />
                </Source>
            )}
        </>
    );
};
