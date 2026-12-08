import { SourceDataTypes } from '@/types/api/source.types';
import type { SelectedPlumeContext } from '@/types/investigation.types';
import { useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { useSourceDetailsSlice } from '@/store/useSourceDetailsSlice/useSourceDetailsSlice';
import { trackEvent } from '@/hooks/useGTM';
import { useFitBounds } from '@/hooks/useMapMovements';
import { INSTRUMENT_DETAILS_MAP } from '@/utils/globals';
import { usePortalQueryParams, getSelectedInstrumentKeys } from '@/utils/usePortalQueryParams';
import SourceDetailsSupportingTab from '@/components/atoms/SourceDetailsSupportingTab/SourceDetailsSupportingTab';
import SourceDetailsFooter from '@/components/molecules/SourceDetailsFooter/SourceDetailsFooter';
import SourceDetailsHeader from '@/components/molecules/SourceDetailsHeader/SourceDetailsHeader';
import { useSourceByNameData } from '@/components/organisms/Map/hooks/useSourceByNameData';
import SourceDetailsObservationsTab from '@/components/organisms/SourceDetailsObservationsTab/SourceDetailsObservationsTab';
import SourceDetailsSkeleton from './SourceDetails.skeleton';
import { useDetailsData, useLocationData, getLocationDetails } from './SourceDetails.utils';
import { useCloseSourceDetailsHandler, useHandleSourceDetailClose } from './useCloseSourceDetails';
import styles from './SourceDetails.module.scss';

const getLatestPlume = (plumes: SourceDataTypes.Plume[]) => {
    const sortedBySceneTimestamp = [...plumes].sort((a, b) => (a.scene_timestamp > b.scene_timestamp ? -1 : 1));

    return sortedBySceneTimestamp.at(0);
};

const SourceDetails = () => {
    const onCloseSourceDetail = useCloseSourceDetailsHandler();
    const setHoveredPlumeId = useSourceDetailsSlice(state => state.setHoveredPlumeId);

    const [{ instrument, details: currentSourceId }] = usePortalQueryParams();
    const isDetailsOpen = typeof currentSourceId === 'string';
    const selectedInstruments = getSelectedInstrumentKeys(instrument);
    const activePlume = useSourceDetailsSlice(state => state.activePlume);
    const setActivePlume = useSourceDetailsSlice(state => state.setActivePlume);
    const searchedPlume = useSourceDetailsSlice(state => state.searchedPlume);
    const fitBounds = useFitBounds();

    const { data, isError, isLoading } = useSourceByNameData(currentSourceId ?? null);
    const { point, plumes, scenes, sourceInfo } = useDetailsData(data);
    const { locationData, isLoading: isLocationDataLoading } = useLocationData(point?.coordinates as [number, number]);
    const { city, district, region, country } = getLocationDetails(locationData);

    useEffect(() => {
        if (plumes === null || plumes.length < 1) return;

        const defaultPlume = searchedPlume
            ? plumes.find(({ plume_id }) => plume_id === searchedPlume)
            : getLatestPlume(plumes);
        if (defaultPlume === undefined) return;

        setActivePlume({
            id: defaultPlume.id,
            bounds: defaultPlume.plume_bounds,
            coordinates: defaultPlume.geometry_json.coordinates,
            sceneID: defaultPlume.scene_id
        });

        defaultPlume.plume_bounds && fitBounds(defaultPlume.plume_bounds, { sourceDetailPadding: true });
    }, [plumes, fitBounds, searchedPlume, setActivePlume]);

    useHandleSourceDetailClose();

    useEffect(() => {
        if (isError) onCloseSourceDetail();
    }, [isError, onCloseSourceDetail]);

    useEffect(() => {
        setHoveredPlumeId(null);
    }, [setHoveredPlumeId]);

    const filteredPlumes = plumes?.filter(({ instrument }) => selectedInstruments.includes(instrument));

    const selectedPlumeContext = useMemo<SelectedPlumeContext | null>(() => {
        if (!currentSourceId || !data) return null;
        const targetPlume =
            (activePlume?.id ? plumes?.find(p => p.id === activePlume.id) : undefined) ??
            filteredPlumes?.[0] ??
            plumes?.[0];
        if (!targetPlume) return null;

        const coords = targetPlume.geometry_json?.coordinates ?? point?.coordinates;
        if (!coords || coords.length < 2) return null;

        const instCode = targetPlume.instrument || '';
        const instMeta = INSTRUMENT_DETAILS_MAP[instCode];
        const runtimePlume = targetPlume as SourceDataTypes.Plume & {
            plume_quality?: string | null;
            sensitivity_mode?: string | null;
            gsd?: number | null;
        };
        const locParts = [city, district, region, country].filter(v => v && v !== 'N/A');

        return {
            plumeId: targetPlume.plume_id,
            plumeUuid: targetPlume.id,
            sourceName: currentSourceId,
            latitude: coords[1],
            longitude: coords[0],
            timestamp: targetPlume.scene_timestamp,
            emissionRateKgHr:
                typeof targetPlume.emission_auto === 'number'
                    ? targetPlume.emission_auto
                    : sourceInfo?.emissions ?? null,
            emissionUncertaintyKgHr:
                typeof targetPlume.emission_uncertainty_auto === 'number'
                    ? targetPlume.emission_uncertainty_auto
                    : sourceInfo?.uncertainty ?? null,
            instrumentCode: instCode,
            instrumentLabel: instMeta?.label || instCode || 'Unknown instrument',
            platform: targetPlume.platform || instMeta?.platform || null,
            detectionQuality: runtimePlume.plume_quality ?? null,
            sensitivityMode: runtimePlume.sensitivity_mode ?? null,
            plumeStatus: targetPlume.status ?? null,
            gsdMeters: typeof runtimePlume.gsd === 'number' ? runtimePlume.gsd : null,
            windSpeedMs:
                typeof targetPlume.wind_speed_avg_auto === 'number'
                    ? targetPlume.wind_speed_avg_auto
                    : null,
            sector: targetPlume.sector || sourceInfo?.sector || '1B2',
            gas: targetPlume.gas || sourceInfo?.gas || 'CH4',
            locationLabel: locParts.length > 0 ? locParts.join(', ') : 'Coordinates only',
            plumePng: targetPlume.plume_png ?? null,
            plumeBounds: targetPlume.plume_bounds ?? null,
            originalSourceLabel: 'Carbon Mapper Open Data Catalog',
            originalSourceUrl: `https://api.carbonmapper.org/api/v1/catalog/plume/${encodeURIComponent(
                targetPlume.plume_id
            )}`,
        };
    }, [activePlume?.id, city, country, currentSourceId, data, district, filteredPlumes, plumes, point?.coordinates, region, sourceInfo]);

    useEffect(() => {
        if (!isDetailsOpen || isLoading || isLocationDataLoading) {
            return;
        }

        const sourceLocation = `${city}, ${district}, ${region}, ${country}`;
        const latestSceneTimestamp = filteredPlumes?.[0]?.scene_timestamp;
        const dateTime = latestSceneTimestamp ? new Date(latestSceneTimestamp) : null;

        trackEvent({
            event: 'source',
            event_name: 'source_impression',
            sourceName: sourceInfo?.name,
            sourceLocation,
            sourceLatestAcquiredDate: dateTime ? dateTime.toDateString() : '',
            sector: sourceInfo?.sector,
            gasType: sourceInfo?.gas,
            plumeCount: filteredPlumes ? filteredPlumes.length : 0,
            sourceEmissionRate: sourceInfo?.emissions,
            sourceEmissionVariance: sourceInfo?.uncertainty
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDetailsOpen, isLoading, isLocationDataLoading]);

    if (!isDetailsOpen) return null;

    return (
        <Card
            aria-label='Source details'
            className='pointer-events-auto fixed bottom-4 left-4 top-[7.5rem] z-30 flex w-[410px] max-w-[calc(100vw-2rem)] flex-col overflow-y-auto border-border bg-card shadow-md'
        >
            {isLoading && <SourceDetailsSkeleton />}
            <SourceDetailsHeader
                coordinates={point?.coordinates as [number, number]}
                city={city}
                district={district}
                region={region}
                country={country}
                sourceInfo={sourceInfo}
            />
            <div className={styles.tabs}>
                <SourceDetailsObservationsTab
                    plumes={filteredPlumes || []}
                    scenes={scenes || []}
                    emissions={sourceInfo?.emissions || 0}
                    uncertainty={sourceInfo?.uncertainty || 0}
                    persistence={sourceInfo?.persistence || 0}
                    gas={sourceInfo?.gas || ''}
                    sourceCoordinates={data?.point.coordinates}
                />
                <SourceDetailsSupportingTab
                    plumes={plumes || []}
                    scenes={scenes || []}
                    sector={sourceInfo?.sector || ''}
                    emissions={sourceInfo?.emissions || 0}
                    gas={sourceInfo?.gas || ''}
                    numDetectedDays={data?.detection_dates?.length}
                    numObservedDays={data?.observation_dates?.length}
                />
            </div>
            <SourceDetailsFooter selectedPlumeContext={selectedPlumeContext} />
        </Card>
    );
};

export default SourceDetails;
