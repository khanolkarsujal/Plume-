import classNames from 'classnames';
import maplibregl from 'maplibre-gl';
import { useRef, useEffect, useState, useCallback } from 'react';
import type { LngLatLike } from 'maplibre-gl';
import { debounce } from '@/utils/debounce';
import { useCountryData } from '@/utils/geocoding';
import { useInitializeMap } from '@/components/organisms/Map/hooks/useInitializeMap';
import type { MiniMapTypes } from './MiniMap.types';
import styles from './MiniMap.module.scss';
import 'maplibre-gl/dist/maplibre-gl.css';

const MiniMap = ({ coordinates, className }: MiniMapTypes.Props) => {
    const [isLoaded, setIsLoaded] = useState(false);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const mapWrapperRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<maplibregl.Map | null>(null);
    const markerRef = useRef<maplibregl.Marker | null>(null);

    const { data: countryData } = useCountryData(coordinates);

    useInitializeMap({
        wrapperRef: mapWrapperRef,
        mapRef,
        coordinates,
        zoom: 3,
        interactive: false,
        renderWorldCopies: false
    });

    const addMarker = (map: maplibregl.Map, coords: LngLatLike) => {
        if (markerRef.current) {
            markerRef.current.remove();
            markerRef.current = null;
        }

        const element = document.createElement('div');
        element.classList.add(styles.marker);

        const marker = new maplibregl.Marker({
            draggable: false,
            element
        });

        marker.setLngLat(coords).addTo(map);

        markerRef.current = marker;
    };

    const onResize = () => mapRef.current?.resize();

    // eslint-disable-next-line react-hooks/exhaustive-deps
    const debouncedOnResize = useCallback(() => debounce(onResize, 200), [mapRef.current]);

    useEffect(() => {
        const map = mapRef.current;

        if (!map || isLoaded || !coordinates) return;

        map.on('load', () => setIsLoaded(true));
    }, [mapRef, coordinates, isLoaded]);

    useEffect(() => {
        const map = mapRef.current;
        const wrapper = wrapperRef.current;

        if (!map || !wrapper || !isLoaded) return;

        if (countryData && countryData.length > 0) {
            const { short_code, bbox } = countryData[0];
            const iso = short_code.toUpperCase();
            map.fitBounds(bbox, { padding: 5, duration: 0 });
            if (map.getLayer('country-boundaries')) {
                map.setPaintProperty('country-boundaries', 'fill-color', [
                    'match',
                    ['get', 'iso_3166_1'],
                    iso,
                    '#AAAEB3',
                    'rgba(0, 0, 0, 0)'
                ]);
            }
        }

        addMarker(map, coordinates);
        wrapper.classList.add('is-loaded');

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [countryData, mapRef, wrapperRef, isLoaded]);

    useEffect(() => {
        const map = mapRef.current;

        if (!isLoaded || !map) return;

        window.addEventListener('resize', debouncedOnResize);

        return () => {
            map.remove();
            mapRef.current = null;
            window.removeEventListener('resize', debouncedOnResize);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mapRef, isLoaded]);

    return (
        <div className={classNames(styles.wrapper, className)} ref={wrapperRef}>
            <div className={styles.map} ref={mapWrapperRef}></div>
        </div>
    );
};

export default MiniMap;
