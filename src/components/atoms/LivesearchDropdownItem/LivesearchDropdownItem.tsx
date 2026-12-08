import type { MouseEvent } from 'react';
import type { FiltersLocation } from '@/store/useFilterStore/useFilterStore';
import { usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { trackSourceSelectEvent, trackSearchSubmitEvent } from '@/hooks/useGTM';
import { useFitBounds, useFlyTo } from '@/hooks/useMapMovements';
import { cn } from '@/lib/utils';
import { usePortalQueryParams } from '@/utils/usePortalQueryParams';
import { useOpenSourceDetailsHandler } from '@/components/organisms/SourceDetails/useCloseSourceDetails';

type Props = {
    location: FiltersLocation;
    type: 'coordinates' | 'location' | 'plume' | 'source';
    sourceName: string;
    callback: () => void;
};

const TYPE_LABELS: Record<Props['type'], string> = {
    plume: 'Plume',
    source: 'Source',
    coordinates: 'Coords',
    location: 'Location'
};

const LivesearchDropdownItem = ({ location, callback, type, sourceName }: Props) => {
    const { setLeftPanel } = usePanelActions();
    const [params, setParams] = usePortalQueryParams();
    const fitBounds = useFitBounds();
    const flyTo = useFlyTo();
    const setSearchedPlume = useSourceDetailsSlice(state => state.setSearchedPlume);

    const onOpenSourceDetail = useOpenSourceDetailsHandler();

    const onPlumeItemClick = () => {
        location.center && flyTo({ center: location.center, zoom: 15, sourceDetailPadding: true });

        location.name && setSearchedPlume(location.name);
        onOpenSourceDetail(sourceName);
        trackSourceSelectEvent('search_dropdown_click_plume', sourceName);
    };

    const onSourceItemClick = () => {
        location.center && flyTo({ center: location.center, zoom: 15, sourceDetailPadding: true });

        onOpenSourceDetail(sourceName);
        trackSourceSelectEvent('search_dropdown_click_source', sourceName);
    };

    const onLocationItemClick = () => {
        const { bbox: bounds, center } = location;

        if (bounds) {
            fitBounds(bounds);
        } else if (center) {
            flyTo({ center, zoom: 14 });
        }

        setParams({ location: location.name, coordinates: undefined });
        trackSearchSubmitEvent('search_dropdown_click_location', { ...params, location: location.name });
    };

    const onCoordinatesItemClick = () => {
        const { center } = location;

        if (!center) return;

        flyTo({ center, zoom: 16 });

        const [lon, lat] = center;
        setParams({ coordinates: { lat, lon }, location: undefined });
        trackSearchSubmitEvent('search_dropdown_click_coordinates', { ...params, coordinates: { lat, lon } });
    };

    const onClick = (event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();

        switch (type) {
            case 'plume':
                onPlumeItemClick();
                break;
            case 'source':
                onSourceItemClick();
                break;
            case 'location':
                onLocationItemClick();
                break;
            case 'coordinates':
                onCoordinatesItemClick();
                break;
        }

        setLeftPanel(null);
        callback();
    };

    const isDetectionType = type === 'plume' || type === 'source';

    return (
        <li
            className='livesearch-dropdown-item'
            data-testid='livesearch-dropdown-item'
            data-cy-id='livesearch-result'
        >
            <button
                type='button'
                onClick={onClick}
                className='flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[12.5px] font-medium text-zinc-800 transition-colors duration-150 hover:bg-[#D95F18]/[0.07] hover:text-zinc-950 focus-visible:bg-[#D95F18]/[0.09] focus-visible:outline-none'
            >
                <span className='min-w-0 truncate'>{location.name}</span>
                <span
                    className={cn(
                        'shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wide',
                        isDetectionType
                            ? 'bg-[#D95F18]/10 text-[#9A3D09]'
                            : 'bg-zinc-100 text-zinc-600'
                    )}
                >
                    {TYPE_LABELS[type]}
                </span>
            </button>
        </li>
    );
};

export default LivesearchDropdownItem;
