import { useAPIFilteredSourceData } from '@/hooks/useSourceData';
import { gatherFilterRanges } from '@/components/organisms/Map/Map.utils';

export const useGetSliderDefaults = () => {
    const { data } = useAPIFilteredSourceData();

    const { maxEmissions: ch4MaxEmissions, maxPlumes: ch4MaxPlumes } = gatherFilterRanges(data?.features ?? [], 'CH4');

    return {
        ch4MaxEmissions,
        ch4MaxPlumes,
        co2MaxEmissions: 0,
        co2MaxPlumes: 0,
        combinedMaxEmissions: ch4MaxEmissions,
        combinedMaxPlumes: ch4MaxPlumes
    };
};
