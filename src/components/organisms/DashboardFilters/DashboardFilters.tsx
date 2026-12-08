import classNames from 'classnames';
import { SlidersHorizontal, X } from 'lucide-react';
import { useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useDrawStoreActions } from '@/store/useDrawStore/useDrawStore';
import { useFilterStore } from '@/store/useFilterStore/useFilterStore';
import { useLeftPanel, usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { trackSearchSubmitEvent } from '@/hooks/useGTM';
import { GLOBAL_IDS } from '@/utils/globals';
import { usePortalQueryParams, useClearQueryParams } from '@/utils/usePortalQueryParams';
import FilterViewTitle from '@/components/atoms/FilterViewTitle/FilterViewTitle';
import FiltersViewItem from '@/components/atoms/FiltersViewItem/FiltersViewItem';
import type { DashboardFiltersTypes } from './DashboardFilters.types';
import { useCloseSourceDetailsHandler } from '../SourceDetails/useCloseSourceDetails';
import {
    Checkboxes,
    Ranges,
    SectorToggle,
    InstrumentToggle,
    CalendarToggle,
    Calendar,
    InstrumentList
} from './DashboardFilters.fields';
import { EmissionConversionSelector } from './EmissionSelector';
import { EpsInput } from './EpsFilter';
import styles from './DashboardFilters.module.scss';

const DashboardFilters = () => {
    const formRef = useRef<HTMLFormElement>(null);
    const calendarRef = useRef<HTMLDivElement>(null);
    const onCloseSourceDetail = useCloseSourceDetailsHandler();

    const isOpen = useLeftPanel() === 'filters';
    const { setLeftPanel } = usePanelActions();
    const view = useFilterStore(state => state.view);

    const clearAllFilters = useClearQueryParams();
    const [params, setParams] = usePortalQueryParams();
    const { setView } = useFilterStore();

    const { deleteAOI } = useDrawStoreActions();

    const onClearAllClick = () => {
        clearAllFilters();
        deleteAOI();
    };

    const handleCalendarScroll = (currentView: DashboardFiltersTypes.ViewType) => {
        if (currentView === 'calendar' || currentView === 'calendar-2nd') {
            const isBottom = currentView === 'calendar-2nd';
            const calendarEl = calendarRef.current;

            if (!calendarEl) return;

            calendarEl.scrollTop = isBottom ? calendarEl.scrollHeight : 0;
        }
    };

    useEffect(() => {
        handleCalendarScroll(view);
    }, [view]);

    return (
        <form
            id={GLOBAL_IDS.dashboard.filters.wrapper}
            ref={formRef}
            onSubmit={event => event.preventDefault()}
        >
            {isOpen ? (
                <Card className='pointer-events-auto fixed bottom-4 left-4 top-[7.5rem] z-30 flex w-[368px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden'>
                    <div className='flex items-center justify-between border-b border-border/80 px-4 py-3'>
                        <div className='flex items-center gap-2'>
                            <SlidersHorizontal className='h-3.5 w-3.5 text-muted-foreground' aria-hidden='true' />
                            <span className='text-xs font-semibold text-foreground'>Filters</span>
                        </div>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon'
                            aria-label='Close filters'
                            onClick={() => setLeftPanel(null)}
                            className='h-7 w-7 text-muted-foreground hover:text-foreground'
                        >
                            <X className='h-3.5 w-3.5' aria-hidden='true' />
                        </Button>
                    </div>

                    <div className='min-h-0 flex-1 overflow-y-auto p-3'>
                        {view === 'main' && (
                            <div className='space-y-3'>
                                <FiltersViewItem
                                    id={GLOBAL_IDS.dashboard.filters.livesearch}
                                    type='livesearch'
                                    bg='white'
                                />

                                <FiltersViewItem id={GLOBAL_IDS.dashboard.filters.top} type='top' bg='blur'>
                                    <CalendarToggle onClick={setView} />
                                    <SectorToggle />
                                    <InstrumentToggle onClick={() => setView('instrument')} />
                                </FiltersViewItem>

                                <FiltersViewItem
                                    id={GLOBAL_IDS.dashboard.filters.main}
                                    type='main'
                                    bg='white'
                                    fill
                                >
                                    <Checkboxes />
                                    <EmissionConversionSelector />
                                    <Ranges />
                                    <EpsInput
                                        label={{
                                            name: 'Plume Cluster Distance (m)',
                                            tooltip:
                                                'The minimum distance (in meters) plumes must be from each \
                                                other to be considered in the same cluster based on the DBSCAN \
                                                algorithm. Otherwise known as Epsilon (ε). The default plume \
                                                cluster distance is 250 meters.'
                                        }}
                                    />
                                </FiltersViewItem>
                            </div>
                        )}

                        {(view === 'calendar' || view === 'calendar-2nd') && (
                            <div className={classNames('scrollbar-hidden', styles.viewInner)} ref={calendarRef}>
                                <FiltersViewItem
                                    bg='white'
                                    type='calendar'
                                    id={GLOBAL_IDS.dashboard.filters.date.toggle}
                                    fill
                                    noPadding
                                >
                                    <FilterViewTitle
                                        title='Select date / range'
                                        onBackClick={() => setView('main')}
                                        onClearClick={() => {
                                            setParams({ date: undefined });
                                            trackSearchSubmitEvent('date clear', {
                                                ...params,
                                                date: null
                                            });
                                        }}
                                    />
                                    <Calendar />
                                </FiltersViewItem>
                            </div>
                        )}

                        {view === 'instrument' && (
                            <div className={classNames('scrollbar-hidden', styles.viewInner)}>
                                <FiltersViewItem
                                    bg='white'
                                    type='select'
                                    id={GLOBAL_IDS.dashboard.filters.instrument.toggle}
                                    fill
                                    noPadding
                                >
                                    <FilterViewTitle
                                        title='Select instruments'
                                        onBackClick={() => setView('main')}
                                        onClearClick={() => {
                                            setParams({ instrument: [] });
                                            trackSearchSubmitEvent('instrument clear', {
                                                ...params,
                                                instrument: []
                                            });
                                        }}
                                    />
                                    <InstrumentList />
                                </FiltersViewItem>
                            </div>
                        )}
                    </div>

                    <div className='flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5'>
                        <Button
                            type='button'
                            variant='outline'
                            size='sm'
                            onClick={onClearAllClick}
                            className='h-8 flex-1 text-xs'
                        >
                            Clear filters
                        </Button>
                        <Button
                            type='button'
                            size='sm'
                            onClick={() => setLeftPanel(null)}
                            className='h-8 flex-1 text-xs'
                        >
                            Done
                        </Button>
                    </div>
                </Card>
            ) : (
                <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    onClick={() => {
                        setLeftPanel('filters');
                        onCloseSourceDetail();
                    }}
                    className='pointer-events-auto fixed left-4 top-[7.5rem] z-20 h-9 gap-1.5 px-3 text-xs font-medium shadow-sm'
                >
                    <SlidersHorizontal className='h-3.5 w-3.5' aria-hidden='true' />
                    <span>Show filters</span>
                </Button>
            )}
        </form>
    );
};

export default DashboardFilters;
