import { SourceDataTypes } from "@/types/api/source.types";
import { MapboxGeoJSONFeature } from "mapbox-gl";
import useSWR from "swr";
import { useEffect, useState } from "react";
import { externalHttpGet } from "@/utils/httpClient";
import { SECRETS } from "@/utils/secrets";
import { SourceDetailsTypes } from "@/components/organisms/SourceDetails/SourceDetails.types";

// Should see where this is used
export const useLocationData = (
  coordinates: [longitude: number, latitude: number] | null,
) => {
  const hasMapbox = Boolean(SECRETS.MAPBOX_TOKEN);
  const url = coordinates
    ? hasMapbox
      ? `https://api.mapbox.com/geocoding/v5/mapbox.places/${coordinates[0]},${coordinates[1]}.json?types=place&types=region&language=en&access_token=${SECRETS.MAPBOX_TOKEN}`
      : `/api/geocoding?lon=${coordinates[0]}&lat=${coordinates[1]}`
    : null;

  const { data, error, isLoading } = useSWR(
    url,
    async (reqUrl: string) => {
      const res = await externalHttpGet(reqUrl);
      if (hasMapbox) return res;
      const props = res?.features?.[0]?.properties ?? {};
      const cityName =
        props.city || props.locality || props.county || props.name || "N/A";
      const regionName = props.state || "N/A";
      const countryName = props.country || "N/A";
      const districtName = props.county || "N/A";
      return {
        features: [
          {
            text_en: cityName,
            context: [
              { id: "district.1", text_en: districtName },
              { id: "region.1", text_en: regionName },
              { id: "country.1", text_en: countryName },
            ],
          },
        ],
      };
    },
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  return {
    locationData: data,
    isError: error,
    isLoading,
  };
};

const getDataFromFeatureContext = (
  feature: SourceDetailsTypes.LocationFeature,
) => {
  const context = Array.isArray(feature?.context) ? feature.context : [];

  const district = context.find(({ id }) => id?.includes("district")) || null;
  const region = context.find(({ id }) => id?.includes("region")) || null;
  const country = context.find(({ id }) => id?.includes("country")) || null;

  return [district, country, region];
};

const getNamesFromContext = (
  context: (SourceDetailsTypes.LocationContext | null)[],
) => context.map((contextItem) => contextItem?.text_en || "N/A");

export const getLocationDetails = (
  locationData: SourceDetailsTypes.LocationData | null,
) => {
  const [feature] = locationData?.features || [];

  if (!feature) {
    return {
      city: "N/A",
      district: "N/A",
      region: "N/A",
      country: "N/A",
    };
  }

  const { text_en: cityName } = feature;
  const contextItems = getDataFromFeatureContext(feature);
  const [districtName, countryName, regionName] =
    getNamesFromContext(contextItems);
  const shortCountryName = countryName === "United States" ? "US" : countryName;

  return {
    city: cityName,
    district: districtName,
    region: regionName,
    country: shortCountryName,
  };
};

// We can do all of this....or we can do locationData.features[0]?.place_name;
export const getLocationDisplay = (
  locationData: SourceDetailsTypes.LocationData | null,
  isLoading: boolean,
  coordinates?: [longitude: number, latitude: number] | null,
) => {
  if (isLoading) return "Loading...";

  const formatCoordsFallback = () =>
    coordinates
      ? `${coordinates[1].toFixed(3)}°, ${coordinates[0].toFixed(3)}°`
      : "Location unavailable";

  if (!locationData || !locationData.features.length) {
    return formatCoordsFallback();
  }

  const [feature] = locationData.features;
  const { text_en: cityName } = feature;

  const contextItems = getDataFromFeatureContext(feature);
  const [, countryName, regionName] = getNamesFromContext(contextItems);
  const shortCountryName = countryName === "United States" ? "US" : countryName;

  const parts = [cityName, regionName, shortCountryName].filter(
    (part, index, arr) =>
      Boolean(part && part !== "N/A") && arr.indexOf(part) === index,
  );

  return parts.length > 0 ? parts.join(", ") : formatCoordsFallback();
};

// Why are we doing all of this data munging?
export const useDetailsData = (
  data: SourceDataTypes.Data | null | undefined,
) => {
  if (!data)
    return {
      point: null,
      plumes: null,
      scenes: null,
      sourceInfo: null,
    };

  const { source_name, source, plumes, point, scenes } = data;
  const { gas, sector, persistence, emission_auto, emission_uncertainty_auto } =
    source;
  const name = source_name.slice(0, source_name.indexOf("?"));

  return {
    point,
    plumes,
    scenes,
    sourceInfo: {
      name,
      gas: gas,
      sector: sector,
      emissions: emission_auto,
      uncertainty: emission_uncertainty_auto,
      persistence,
    },
  };
};

// Plume timestamps are plume[3:18] - we could also use a regex to be more safe....
// emi20231205t074315p05043-A
// GAO20200715t163629p0000-H
// ang20221024t180037-A
export const getLatestPlumeFromPlumeIds = (plumeIds: string[]) =>
  [...plumeIds]
    .sort((a, b) => (a.slice(3, 18) > b.slice(3, 18) ? -1 : 1))
    .at(0);

export const getLatestPlumeFromPlumes = <T>(
  plumes: T[],
  getter: (o: T) => string,
) => [...plumes].sort((a, b) => (getter(a) > getter(b) ? -1 : 1)).at(0);

export const getLatestPlumeFromSourceFeature = (
  sourceFeature: MapboxGeoJSONFeature,
) => {
  const plumeIds: string[] = sourceFeature.properties?.plume_ids
    ? JSON.parse(sourceFeature.properties.plume_ids)
    : [];

  return getLatestPlumeFromPlumeIds(plumeIds);
};
