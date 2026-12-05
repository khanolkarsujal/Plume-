import { INSTRUMENT_MAP, MAX_PERSISTENCE_LIMIT } from '@/store/useFilterStore/static';
import { defaultDateStart, defaultDateEnd, FiltersDate } from '@/store/useFilterStore/useFilterStore';
import { trackSearchSubmitEvent } from '@/hooks/useGTM';
import { formatDate } from '@/utils/formatDate';
import { GLOBAL_IDS } from '@/utils/globals';
import { usePortalQueryParams, toggleArrayValues } from '@/utils/usePortalQueryParams';
import CalendarDatePicker from '@/components/atoms/CalendarDatePicker/CalendarDatePicker';
import FilterFieldset from '@/components/atoms/FilterFieldset/FilterFieldset';
import FilterInput from '@/components/atoms/FilterInput/FilterInput';
import FilterRange from '@/components/atoms/FilterRange/FilterRange';
import ToggleInput from '@/components/atoms/SceneListToggleInput/SceneListToggleInput';
import FilterCheckboxGroup from '@/components/molecules/CheckboxGroup/CheckboxGroup';
import FilterDate from '@/components/molecules/FilterDate/FilterDate';
import FilterSelectList from '@/components/molecules/FilterSelectList/FilterSelectList';
import withTooltipTextLabel from '@/hoc/withTooltipTextLabel/withTooltipTextLabel';
import type { DashboardFiltersTypes } from './DashboardFilters.types';
import { useGetSliderDefaults } from '../Map/hooks/useGetSliderDefaults';
import { handleToggleDisplay } from './DashboardFilters.utils';

/*
 * Select Filters toggles:
 *  - Sector (fixed to Oil & Gas)
 *  - Instrument (all instruments)
 */
export const SectorToggle = () => {
    return (
        <FilterFieldset legend='Sector'>
            <FilterInput
                type='select'
                label='Sector'
                options={{
                    value: 'Oil & Gas',
                    inputNameTag: 'sector',
                    alt: 'Oil & Gas sector',
                    placeholder: 'Oil & Gas',
                    id: GLOBAL_IDS.dashboard.filters.select.toggle,
                    onClick: () => undefined,
                    disabled: true
                }}
            />
        </FilterFieldset>
    );
};

export const InstrumentToggle = ({ onClick }: DashboardFiltersTypes.FieldToggleProps) => {
    const [{ instrument }] = usePortalQueryParams();

    return (
        <FilterFieldset legend='Select instrument'>
            <FilterInput
                type='select'
                label='Instrument'
                options={{
                    value: handleToggleDisplay(instrument, INSTRUMENT_MAP),
                    inputNameTag: 'instrument',
                    alt: 'select instrument',
                    placeholder: 'Select instrument',
                    id: GLOBAL_IDS.dashboard.filters.instrument.toggle,
                    onClick
                }}
            />
        </FilterFieldset>
    );
};

export const InstrumentList = () => {
    const [params, setParams] = usePortalQueryParams();
    const { instrument } = params;

    const instrumentDetails = Object.entries(INSTRUMENT_MAP).map(([key, value]) => ({
        name: key,
        displayName: value,
        checked: instrument.includes(key),
        onClick: () => {
            const newValues = toggleArrayValues(key, instrument);

            setParams({ instrument: newValues.length === Object.keys(INSTRUMENT_MAP).length ? [] : newValues });
            trackSearchSubmitEvent('instrument', {
                ...params,
                instrument: newValues
            });
        }
    }));

    return (
        <FilterSelectList
            items={instrumentDetails}
            isAll={instrument.length === 0}
            onAllItemClick={() => {
                setParams({ instrument: [] });
                trackSearchSubmitEvent('instrument all', {
                    ...params,
                    instrument: []
                });
            }}
        />
    );
};

/*
 * Gas Type (CH4 only)
 */
export const Checkboxes = () => {
    const items = [
        {
            value: 'CH4',
            isChecked: true,
            onClick: () => undefined
        }
    ];

    return (
        <FilterFieldset legend='Advanced gas type filters' small>
            <FilterCheckboxGroup
                items={items}
                label={{
                    name: 'Gas Type',
                    tooltip: (
                        <span>
                            Methane (CH<sub>4</sub>) detected during imaging operations.
                        </span>
                    )
                }}
            />
        </FilterFieldset>
    );
};

export const ToggleWithLabel = withTooltipTextLabel(ToggleInput);

/*
 *  Range filters
 *  Items: emission rate, plume count, source persistence
 */
export const Ranges = () => {
    const { combinedMaxEmissions, combinedMaxPlumes } = useGetSliderDefaults();

    const [params, setParams] = usePortalQueryParams();
    const { emission_min, emission_max, plume_min, plume_max, persistence_min, persistence_max } = params;
    const emissionRateFrom = emission_min ?? 0;
    const emissionRateTo = emission_max ?? combinedMaxEmissions;
    const plumeCountFrom = plume_min ?? 0;
    const plumeCountTo = plume_max ?? combinedMaxPlumes;
    const persistenceFrom = persistence_min ?? 0;
    const persistenceTo = persistence_max ?? MAX_PERSISTENCE_LIMIT;

    const emissionStep = 100;
    const plumeStep = 1;
    const persistenceStep = 1;

    return (
        <FilterFieldset legend='Advanced range filters'>
            <FilterRange
                min={0}
                max={combinedMaxEmissions <= 0 ? emissionStep : combinedMaxEmissions}
                values={[emissionRateFrom, emissionRateTo <= 0 ? emissionStep : emissionRateTo]}
                step={emissionStep}
                isPercentage={false}
                onChange={([from, to]) => {
                    const emission_min = from === 0 ? undefined : from;
                    const emission_max = to === combinedMaxEmissions ? undefined : to;

                    setParams({ emission_min, emission_max });
                    trackSearchSubmitEvent('emission rate', { ...params, emission_min, emission_max });
                }}
                label={{
                    name: 'Source Emission Rate',
                    tooltip: (
                        <span>
                            The mass of CH<sub>4</sub> emitted per unit of time for an individual source (kg/hr).
                        </span>
                    )
                }}
            />
            <FilterRange
                min={0}
                max={combinedMaxPlumes <= 0 ? plumeStep : combinedMaxPlumes}
                values={[plumeCountFrom, plumeCountTo <= 0 ? plumeStep : plumeCountTo]}
                step={plumeStep}
                isPercentage={false}
                onChange={([from, to]) => {
                    const plume_min = from === 0 ? undefined : from;
                    const plume_max = to === combinedMaxPlumes ? undefined : to;
                    setParams({ plume_min, plume_max });
                    trackSearchSubmitEvent('plume count', { ...params, plume_min, plume_max });
                }}
                label={{
                    name: 'Number of Plumes',
                    tooltip: <span>The total number of identifiable plumes attributed to a single source.</span>
                }}
            />
            <FilterRange
                min={0}
                max={MAX_PERSISTENCE_LIMIT}
                values={[persistenceFrom, persistenceTo]}
                step={persistenceStep}
                isPercentage={true}
                onChange={([from, to]) => {
                    const persistence_min = from === 0 ? undefined : from;
                    const persistence_max = to === MAX_PERSISTENCE_LIMIT ? undefined : to;
                    setParams({ persistence_min, persistence_max });
                    trackSearchSubmitEvent('source persistence', { ...params, persistence_min, persistence_max });
                }}
                label={{
                    name: 'Source Persistence',
                    tooltip: (
                        <span>
                            (Experimental): The frequency at which a point source emits. Defined as the number of plumes
                            detected divided by the total number of overpasses.
                        </span>
                    )
                }}
            />
        </FilterFieldset>
    );
};

/*
 * Calendar
 */
export const CalendarToggle = ({ onClick }: DashboardFiltersTypes.FieldCalendarToggleProps) => {
    const [{ date }] = usePortalQueryParams();
    const start: FiltersDate = date?.date_start ?? null;
    const end: FiltersDate = date?.date_end ?? null;

    return (
        <FilterFieldset legend='Select date'>
            <FilterDate onClick={onClick} date={{ start, end }} />
        </FilterFieldset>
    );
};

export const CalendarItem = ({ type }: DashboardFiltersTypes.CalendarItemProps) => {
    const [params, setParams] = usePortalQueryParams();
    const { date } = params;
    const dateStart: FiltersDate = date?.date_start ?? null;
    const dateEnd: FiltersDate = date?.date_end ?? null;

    const activeDate = type === 'start' ? dateStart : dateEnd;
    const onChange = (newDate: FiltersDate) => {
        const date = {
            date_start: type === 'start' ? newDate : dateStart,
            date_end: type === 'end' ? newDate : dateEnd
        };

        setParams({ date });
        trackSearchSubmitEvent('date', { ...params, date });
    };

    const setDate = (date: Date | null) => (date ? onChange({ date, display: formatDate(date) }) : onChange(date));

    return (
        <CalendarDatePicker
            date={activeDate ? activeDate.date : null}
            minDate={type === 'end' ? dateStart?.date : undefined}
            maxDate={type === 'start' ? dateEnd?.date : undefined}
            activeDateStart={
                type === 'start'
                    ? dateStart?.date ?? defaultDateStart.toDate()
                    : dateEnd?.date ?? defaultDateEnd.toDate()
            }
            onChange={setDate}
            label={type === 'start' ? 'from' : 'to'}
        />
    );
};

export const Calendar = () => (
    <>
        <CalendarItem type='start' />
        <CalendarItem type='end' />
    </>
);
