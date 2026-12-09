import { zodResolver } from '@hookform/resolvers/zod';
import dynamic from 'next/dynamic';
import * as z from 'zod';
import type { FormEvent, KeyboardEvent } from 'react';
import { useId, useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { ComponentSearch } from '@/components/ui/component-search';
import { useFilterStore } from '@/store/useFilterStore/useFilterStore';
import { usePanelActions } from '@/store/usePanelStore/usePanelStore';
import { debounce } from '@/utils/debounce';
import { useLocation } from '@/utils/geocoding';
import { shortenText } from '@/utils/shortenText';
import { usePortalQueryParams } from '@/utils/usePortalQueryParams';
import { useCloseSourceDetailsHandler } from '@/components/organisms/SourceDetails/useCloseSourceDetails';

const LivesearchDropdown = dynamic(() => import('../LivesearchDropdown/LivesearchDropdown'), { ssr: false });

const DashboardLivesearch = () => {
    const { setLeftPanel } = usePanelActions();
    const [searchInput, setSearchInput] = useState<string>('');
    const setLivesearchTerm = useFilterStore(state => state.setLivesearchTerm);
    const setFilterView = useFilterStore(state => state.setView);
    const onCloseSourceDetail = useCloseSourceDetailsHandler();
    const [{ location }, setParams] = usePortalQueryParams();
    const { locationData } = useLocation(location ?? undefined);
    const selectedLocation = locationData.at(0);

    const id = useId();

    const schema = z.object({
        livesearch: z.string().min(3)
    });

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
        watch
    } = useForm({
        defaultValues: {
            livesearch: ''
        },
        resolver: zodResolver(schema)
    });
    const watchField = watch('livesearch');

    const onChange = handleSubmit(async ({ livesearch }) => {
        onCloseSourceDetail();
        setFilterView('main');
        setLeftPanel('filters');
        setSearchInput(livesearch);
        setLivesearchTerm(livesearch);
    });

    const onSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void onChange();
    };

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedOnChange = useCallback(debounce(onChange, 30), []);

    useEffect(() => {
        if (errors.livesearch || selectedLocation?.name) {
            setSearchInput('');
            if (!watchField) {
                setLivesearchTerm('');
            }
        }
    }, [errors.livesearch, selectedLocation?.name, watchField, setLivesearchTerm]);

    const handleClear = () => {
        reset({ livesearch: '' });
        setSearchInput('');
        setLivesearchTerm('');
        if (selectedLocation?.name) {
            setParams({ location: null });
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Escape') {
            handleClear();
            setLeftPanel(null);
        }
    };

    const hasValue = Boolean(watchField?.length || selectedLocation?.name);

    return (
        <>
            <form className='w-[220px] sm:w-[290px]' onSubmit={onSubmit}>
                <ComponentSearch
                    type='text'
                    autoComplete='off'
                    {...register('livesearch', {
                        onChange: debouncedOnChange
                    })}
                    id={`livesearch-input-${id}`}
                    placeholder={
                        selectedLocation?.name
                            ? shortenText(selectedLocation.name, 30)
                            : 'Search location, coordinates, plume or source ID'
                    }
                    aria-label='Search location, coordinates, plume or source ID'
                    data-cy-id='livesearch-input'
                    showClear={hasValue}
                    onClear={handleClear}
                    onKeyDown={handleKeyDown}
                />
            </form>
            {watchField && !errors.livesearch && <LivesearchDropdown searchInput={searchInput} callback={reset} />}
        </>
    );
};

export default DashboardLivesearch;
