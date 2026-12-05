import { ApiGetCountryTypes } from '@/types/api/country.types';
import useSWRImmutable from 'swr/immutable';
import { useState } from 'react';
import type { ApiGetLocationTypes } from '@/types/api/location.types';
import { SECRETS } from '@/utils/secrets';
import { externalHttpGet } from './httpClient';

type PhotonResponse = {
    features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
            osm_id?: number;
            name?: string;
            city?: string;
            state?: string;
            country?: string;
            extent?: [number, number, number, number];
        };
    }>;
};

export const useLocation = (
    name: string | undefined
): { locationData: ApiGetLocationTypes.ResponseData; isError: boolean; isLoading: boolean } => {
    const hasMapbox = Boolean(SECRETS.MAPBOX_TOKEN);
    const url =
        name === undefined || name === ''
            ? null
            : hasMapbox
              ? `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(name)}.json?limit=5&access_token=${SECRETS.MAPBOX_TOKEN}`
              : `https://photon.komoot.io/api/?q=${encodeURIComponent(name)}&limit=5`;

    const { error, isLoading, data } = useSWRImmutable<ApiGetLocationTypes.RequestData & PhotonResponse>(
        url,
        externalHttpGet
    );

    const locationData = hasMapbox
        ? (data?.features ?? [])
              .map(({ bbox, center, place_name, id }) => {
                  const nameFormated = place_name.replace(', United States', ', US');
                  const separatedWithComma = name ? (name as string).split(',') : [];
                  const isWithComma = separatedWithComma.length === 2;
                  let centerUpdated = center;
                  let centerBbox: [number, number, number, number] | null = bbox;
                  if (isWithComma) {
                      const isNumbers = !!parseFloat(separatedWithComma[0]) && !!parseFloat(separatedWithComma[1]);
                      if (isNumbers) {
                          centerUpdated = [parseFloat(separatedWithComma[0]), parseFloat(separatedWithComma[1])];
                          centerBbox = null;
                      }
                  }
                  return {
                      id,
                      bbox: centerBbox,
                      center: centerUpdated,
                      name: nameFormated
                  };
              })
              .filter(({ center, bbox }) => center || bbox)
        : ((data as PhotonResponse | undefined)?.features ?? [])
              .map((feature, idx) => {
                  const props = feature.properties ?? {};
                  const coords = feature.geometry?.coordinates;
                  if (!coords) return null;
                  const parts = [props.name, props.state, props.country]
                      .filter(Boolean)
                      .map(p => (p === 'United States' ? 'US' : p));
                  const uniqueParts = parts.filter((item, i) => parts.indexOf(item) === i);
                  const extent = props.extent;
                  const bbox: [number, number, number, number] | null =
                      extent && extent.length === 4 ? [extent[0], extent[3], extent[2], extent[1]] : null;
                  return {
                      id: `photon.${props.osm_id ?? idx}`,
                      bbox,
                      center: coords as [number, number],
                      name: uniqueParts.join(', ') || name || ''
                  };
              })
              .filter((item): item is NonNullable<typeof item> => item !== null && Boolean(item.name));

    return {
        locationData,
        isError: error,
        isLoading
    };
};

export const useCountryData = (
    coords: [number, number]
): { data: ApiGetCountryTypes.ResponseData; isError: boolean; isLoading: boolean } => {
    const [data, setData] = useState<ApiGetCountryTypes.ResponseData>([]);
    const hasMapbox = Boolean(SECRETS.MAPBOX_TOKEN);
    const url = !coords
        ? null
        : hasMapbox
          ? `https://api.mapbox.com/geocoding/v5/mapbox.places/${coords.join(
                ','
            )}.json?limit=1&types=country&language=en&access_token=${SECRETS.MAPBOX_TOKEN}`
          : `https://photon.komoot.io/reverse?lon=${coords[0]}&lat=${coords[1]}`;

    const { error, isLoading } = useSWRImmutable<ApiGetCountryTypes.RequestData & PhotonResponse>(
        url,
        externalHttpGet,
        {
            onSuccess: res => {
                if (hasMapbox && res?.features) {
                    setData(
                        res.features.map(({ bbox, properties: { short_code } }) => ({
                            bbox: short_code === 'us' ? [-128.00165, 25.396308, -66.93457, 49.345786] : bbox,
                            short_code
                        }))
                    );
                } else {
                    const props = (res as PhotonResponse | undefined)?.features?.[0]?.properties as
                        | { countrycode?: string; extent?: [number, number, number, number] }
                        | undefined;
                    if (props?.countrycode) {
                        const short_code = props.countrycode.toLowerCase();
                        const ext = props.extent;
                        const bbox: [number, number, number, number] =
                            short_code === 'us'
                                ? [-128.00165, 25.396308, -66.93457, 49.345786]
                                : ext && ext.length === 4
                                  ? [ext[0], ext[3], ext[2], ext[1]]
                                  : [coords[0] - 5, coords[1] - 5, coords[0] + 5, coords[1] + 5];
                        setData([{ bbox, short_code }]);
                    }
                }
            }
        }
    );

    return {
        data,
        isError: error,
        isLoading
    };
};
