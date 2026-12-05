import useSWR from 'swr';
import { externalHttpGet } from '@/utils/httpClient';
import { SECRETS } from '@/utils/secrets';

export interface GeocodingCountryFeature {
    id: string;
    type: string;
    place_type: string[];
    relevance: number;
    properties: {
        mapbox_id: string;
        short_code: string;
        wikidata: string;
    };
    text: string;
    place_name: string;
    bbox: [number, number, number, number];
    center: [number, number];
    geometry: {
        type: string;
        coordinates: [number, number];
    };
    context: {
        id: string;
        wikidata: string;
        text: string;
        short_code: string;
    }[];
}

interface GeocodingCountryResponse {
    attribution: string;
    features: GeocodingCountryFeature[];
    query: string[];
    type: 'FeatureCollection';
}

export interface GeocodingCountry {
    bbox: [number, number, number, number];
    short_code: string;
}

export const useCountryData = (coords: [number, number]) => {
    const hasMapbox = Boolean(SECRETS.MAPBOX_TOKEN);
    const url = !coords
        ? null
        : hasMapbox
          ? `https://api.mapbox.com/geocoding/v5/mapbox.places/${coords.join(
                ','
            )}.json?types=country&limit=1&language=en&access_token=${SECRETS.MAPBOX_TOKEN}`
          : `https://photon.komoot.io/reverse?lon=${coords[0]}&lat=${coords[1]}`;

    const { data, error: isError, isLoading } = useSWR<
        GeocodingCountryResponse & {
            features?: Array<{ properties?: { countrycode?: string; extent?: [number, number, number, number] } }>;
        }
    >(url, externalHttpGet);

    const photonProps = data?.features?.[0]?.properties as
        | { countrycode?: string; extent?: [number, number, number, number] }
        | undefined;

    const geocodingItems = hasMapbox
        ? data?.features?.map(({ bbox, properties: { short_code } }) => ({
              bbox: short_code === 'us' ? [-130, 26, -64, 45] : bbox,
              short_code
          }))
        : photonProps?.countrycode
          ? [
                {
                    bbox:
                        photonProps.countrycode.toLowerCase() === 'us'
                            ? [-130, 26, -64, 45]
                            : photonProps.extent && photonProps.extent.length === 4
                              ? [
                                    photonProps.extent[0],
                                    photonProps.extent[3],
                                    photonProps.extent[2],
                                    photonProps.extent[1]
                                ]
                              : [coords[0] - 5, coords[1] - 5, coords[0] + 5, coords[1] + 5],
                    short_code: photonProps.countrycode.toLowerCase()
                }
            ]
          : undefined;

    return {
        data: geocodingItems as GeocodingCountry[] | undefined,
        isError,
        isLoading
    };
};
