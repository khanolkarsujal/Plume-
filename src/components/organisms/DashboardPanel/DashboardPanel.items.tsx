import { AnimatePresence } from 'framer-motion';
import { useEffect } from 'react';
import { useMap } from 'react-map-gl/maplibre';
import { useDrawMode, useDrawStoreActions } from '@/store/useDrawStore/useDrawStore';
import { useIsAccessibility, useSetIsAccessibility } from '@/store/useGlobalStore/useGlobalStore';
import { useMapLayersSlice } from '@/store/useMapLayersSlice/useMapLayersSlice';
import { useRightPanel, useIsLayersPanelOpen, usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { useFitBounds } from '@/hooks/useMapMovements';
import { DEFAULT_BOUNDS } from '@/utils/globals';
import { usePortalQueryParams } from '@/utils/usePortalQueryParams';
import ButtonBox from '@/components/atoms/ButtonBox/ButtonBox';
import ButtonIcon from '@/components/atoms/ButtonIcon/ButtonIcon';
import { type Position as TooltipPosition } from '@/components/atoms/Tooltip/Tooltip';
import LayersPanel from '@/components/molecules/LayersPanel/LayersPanel';

/**
 * Top Right Button Stack:
 * - Sources List
 */
export const SourceListToggle = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const [{ details }] = usePortalQueryParams();
    const isDetailsOpen = typeof details === 'string';
    const rightPanel = useRightPanel();
    const setRightPanel = usePanelActions().setRightPanel;
    const onClick = () => setRightPanel('sources');

    return !isDetailsOpen ? (
        <ButtonIcon
            icon='list'
            ariaLabel='Toggle source list'
            onClick={onClick}
            options={{
                active: rightPanel === 'sources'
            }}
            tooltip={{
                text: 'Sources',
                position
            }}
        />
    ) : null;
};

/*
 * Right Button Stack:
 * - Reset Camera
 * - Zoom In
 * - Zoom Out
 * - Layers Panel
 * - Measure Tool
 */
export const ResetCamera = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const activePlume = useSourceDetailsSlice(state => state.activePlume);
    const fitBounds = useFitBounds();

    const [{ details }] = usePortalQueryParams();
    const isDetailsOpen = typeof details === 'string';

    const onClickHandler = () => fitBounds(DEFAULT_BOUNDS);
    const detailsOnClickHandler = () => {
        activePlume?.bounds && fitBounds(activePlume.bounds, { sourceDetailPadding: true });
    };

    const props = {
        global: {
            icon: 'globe',
            ariaLabel: 'Reset map camera to global view',
            onClick: onClickHandler,
            tooltip: {
                text: 'Global View',
                position
            }
        },
        details: {
            icon: 'crosshair',
            ariaLabel: 'Reset map camera to source position',
            onClick: detailsOnClickHandler,
            tooltip: {
                text: 'Source Position',
                position
            }
        }
    } as const;

    return <ButtonIcon {...props[isDetailsOpen ? 'details' : 'global']} />;
};

export const ZoomIn = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const { mainMap } = useMap();

    return (
        <ButtonIcon
            cyID='zoom-in'
            icon='plus'
            ariaLabel='Zoom in map camera'
            onClick={() => mainMap?.zoomIn()}
            tooltip={{
                text: 'Zoom in',
                position
            }}
        />
    );
};

export const ZoomOut = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const { mainMap } = useMap();

    return (
        <ButtonIcon
            cyID='zoom-out'
            icon='minus'
            ariaLabel='Zoom out map camera'
            onClick={() => mainMap?.zoomOut()}
            tooltip={{
                text: 'Zoom out',
                position
            }}
        />
    );
};

export const LayersPanelToggle = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const isLayersPanelOpen = useIsLayersPanelOpen();
    const { setIsLayersPanelOpen } = usePanelActions();

    return (
        <>
            <AnimatePresence>{isLayersPanelOpen && <LayersPanel key='layers-panel' />}</AnimatePresence>
            <ButtonIcon
                icon='layers'
                ariaLabel='Toggle layers panel'
                onClick={() => setIsLayersPanelOpen(!isLayersPanelOpen)}
                options={{
                    active: isLayersPanelOpen
                }}
                tooltip={{
                    text: 'Layers Panel',
                    position
                }}
                className='layers-toggle'
            />
        </>
    );
};

export const MeasureToggle = ({ tooltipPosition: position }: { tooltipPosition: TooltipPosition }) => {
    const { setDrawMode } = useDrawStoreActions();
    const drawMode = useDrawMode();

    const onClick = () => setDrawMode('draw_radius');

    return (
        <ButtonIcon
            icon='measure'
            ariaLabel='Toggle measure tool'
            onClick={onClick}
            options={{
                active: drawMode === 'draw_radius'
            }}
            tooltip={{
                text: 'Measure Tool',
                position
            }}
        />
    );
};

/*
 * Bottom Right Button Stack:
 * - Summary Statistics
 * - Accessibility
 */
export const SummaryStatisticsToggle = () => {
    const isOpen = useRightPanel() === 'statistics';
    const { setRightPanel } = usePanelActions();

    return (
        <ButtonBox onClick={() => setRightPanel(isOpen ? null : 'statistics')} small transparent icon='stats'>
            Summary Statistics
        </ButtonBox>
    );
};

export const AccessibilityToggle = () => {
    const activeBasemap = useMapLayersSlice(state => state.activeBasemap);
    const { setActiveBasemap } = useMapLayersSlice();
    const isAccessibility = useIsAccessibility();
    const setIsAccessibility = useSetIsAccessibility();

    const onClickHandler = () => {
        setActiveBasemap(!isAccessibility ? 'accessibility' : 'og');
        setIsAccessibility(!isAccessibility);
    };

    useEffect(() => {
        activeBasemap !== 'accessibility' && setIsAccessibility(false);
    }, [activeBasemap, setIsAccessibility]);

    useEffect(() => {
        document.body.classList.toggle('is-accessibility', isAccessibility);
    }, [isAccessibility]);

    return (
        <ButtonBox
            onClick={onClickHandler}
            small
            transparent
            filled={isAccessibility}
            icon='accessibility'
            ariaLabel={`Turn ${isAccessibility ? 'off' : 'on'} accessibility mode`}
        />
    );
};
