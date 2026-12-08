import { ArrowUpDown, X } from 'lucide-react';
import { useState, memo } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { useRightPanel, usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { trackEvent } from '@/hooks/useGTM';
import { useSourcesInView } from '@/hooks/useSourceData';
import SourcesList from '@/components/molecules/SourcesList/SourcesList';
import { MapTypes } from '../Map/Map.types';

export type SortOption = 'time-desc' | 'time-published-desc' | 'emission-desc';

// WARNING: Sorts in-place. Can return a new array if necessary
const sortSources = (sources: MapTypes.MapboxFeature[], sort: SortOption, isReversed: boolean) => {
    switch (sort) {
        case 'time-desc': {
            sources.sort((a, b) => {
                const dateMinA = a.properties.timestamp_min ?? '';
                const dateMaxA = a.properties.timestamp_max ?? '';
                const dateMinB = b.properties.timestamp_min ?? '';
                const dateMaxB = b.properties.timestamp_max ?? '';
                const aSortKey = isReversed ? `${dateMinA}-${a.id}` : `${dateMaxA}-${a.id}`;
                const bSortKey = isReversed ? `${dateMinB}-${b.id}` : `${dateMaxB}-${b.id}`;

                return isReversed ? (aSortKey < bSortKey ? -1 : 1) : aSortKey < bSortKey ? 1 : -1;
            });
            break;
        }
        case 'time-published-desc': {
            sources.sort((a, b) => {
                const publishedDateMinA = a.properties.published_at_min ?? '';
                const publishedDateMaxA = a.properties.published_at_max ?? '';
                const publishedDateMinB = b.properties.published_at_min ?? '';
                const publishedDateMaxB = b.properties.published_at_max ?? '';
                const aSortKey = isReversed ? `${publishedDateMinA}-${a.id}` : `${publishedDateMaxA}-${a.id}`;
                const bSortKey = isReversed ? `${publishedDateMinB}-${b.id}` : `${publishedDateMaxB}-${b.id}`;

                return isReversed ? (aSortKey < bSortKey ? -1 : 1) : aSortKey < bSortKey ? 1 : -1;
            });
            break;
        }
        case 'emission-desc': {
            sources.sort((a, b) => {
                const aSortKey = a.properties.emission_auto;
                const bSortKey = b.properties.emission_auto;

                const isAValid = aSortKey !== null && aSortKey !== 0;
                const isBValid = bSortKey !== null && bSortKey !== 0;

                if (!isAValid && !isBValid) return 0;
                if (!isAValid) return 1;
                if (!isBValid) return -1;

                return isReversed ? (aSortKey < bSortKey ? -1 : 1) : aSortKey < bSortKey ? 1 : -1;
            });
            break;
        }

        default:
            console.error('Invalid sort type');
    }

    return sources;
};

const sortOptions: { value: SortOption; label: string }[] = [
    {
        value: 'time-desc',
        label: 'Date Acquired'
    },
    {
        value: 'time-published-desc',
        label: 'Date Published'
    },
    {
        value: 'emission-desc',
        label: 'Emission Rate'
    }
];

const Sources = () => {
    const { setRightPanel } = usePanelActions();
    const setIsUserClosed = useSourceDetailsSlice(state => state.setIsUserClosed);

    const [sort, setSort] = useState<SortOption>('time-desc');
    const [isReversed, setIsReversed] = useState<boolean>(false);

    const { data: sources, isLoading } = useSourcesInView();
    const listItems = sortSources(sources?.features ?? [], sort, isReversed);

    const onClose = () => {
        setIsUserClosed(true);
        setRightPanel(null);
    };

    return (
        <Card className='pointer-events-auto fixed bottom-20 right-14 top-[7.5rem] z-20 flex w-[348px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden'>
            <div className='flex items-center justify-between border-b border-border/80 px-4 py-3'>
                <span className='text-xs font-semibold tracking-tight text-foreground'>Sources</span>

                <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label='Close Sources'
                    onClick={onClose}
                    className='h-7 w-7 text-muted-foreground hover:text-foreground'
                >
                    <X className='h-3.5 w-3.5' aria-hidden='true' />
                </Button>
            </div>

            <div className='flex items-center gap-2 border-b border-border px-3 py-2'>
                <Select
                    value={sort}
                    onValueChange={value => {
                        trackEvent({
                            event: 'source',
                            event_name: 'source_sort',
                            sortType: sortOptions.filter(item => item.value === value)[0]?.label ?? value,
                            sortOrder: 'DESC'
                        });
                        setSort(value as SortOption);
                    }}
                >
                    <SelectTrigger className='h-8 flex-1 text-xs'>
                        <SelectValue placeholder='Sort by' />
                    </SelectTrigger>
                    <SelectContent>
                        {sortOptions.map(option => (
                            <SelectItem key={option.value} value={option.value} className='text-xs'>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                <Button
                    type='button'
                    variant={isReversed ? 'secondary' : 'outline'}
                    size='icon'
                    aria-label='Reverse sort order'
                    onClick={() => {
                        trackEvent({
                            event: 'source',
                            event_name: 'source_sort',
                            sortType: sortOptions.filter(item => item.value === sort)[0]?.label ?? sort,
                            sortOrder: isReversed ? 'DESC' : 'ASC'
                        });
                        setIsReversed(!isReversed);
                    }}
                    className='h-8 w-8 shrink-0'
                >
                    <ArrowUpDown className='h-3.5 w-3.5' aria-hidden='true' />
                </Button>
            </div>

            <div className='relative min-h-0 flex-1 overflow-hidden [&>div]:h-full'>
                <SourcesList sorting={sort} isReversed={isReversed} sources={listItems} isLoading={isLoading} />
            </div>
        </Card>
    );
};

function SourcesWrapper() {
    if (useRightPanel() !== 'sources') return null;
    return <Sources />;
}

export default memo(SourcesWrapper);
