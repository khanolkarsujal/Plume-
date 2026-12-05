'use client';

import * as turf from '@turf/turf';
import classNames from 'classnames';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactGlMap, { Layer, Source, type MapLayerMouseEvent, type MapRef } from 'react-map-gl/maplibre';
import type { EvidenceObservation, SelectedPlumeContext } from '@/types/investigation.types';
import { MAP_STYLES_CONFIG } from '@/utils/globals';
import 'maplibre-gl/dist/maplibre-gl.css';
import styles from './ComparisonMap.module.scss';

interface ComparisonMapProps {
    selectedPlume: SelectedPlumeContext;
    searchRadiusKm: number;
    emitMatches: EvidenceObservation[];
    marsMatches: EvidenceObservation[];
    cmHistoricalMatches: EvidenceObservation[];
    highlightedId: string | null;
    onSelectObservation: (obs: EvidenceObservation | null) => void;
}

type LayerKey = 'original' | 'emit' | 'mars' | 'cmHistorical' | 'radius';

interface SelectedFeatureInspector {
    id: string;
    sourceLabel: string;
    observationDate: string;
    instrument: string;
    distanceKm: number | null;
    emissionRateKgHr: number | null;
    enhancementMax?: number | null;
    sourceRecordUrl: string;
    deduplicatedNote?: string | null;
}

const INTERACTIVE_LAYER_IDS = [
    'cmp-original-point',
    'cmp-emit-circle-fill',
    'cmp-mars-circle-fill',
    'cmp-cm-circle-fill',
];

export const ComparisonMap = ({
    selectedPlume,
    searchRadiusKm,
    emitMatches,
    marsMatches,
    cmHistoricalMatches,
    highlightedId,
    onSelectObservation,
}: ComparisonMapProps) => {
    const mapRef = useRef<MapRef>(null);
    const [basemap, setBasemap] = useState<'og' | 'satellite'>('og');
    const [visibleLayers, setVisibleLayers] = useState<Record<LayerKey, boolean>>({
        original: true,
        emit: true,
        mars: true,
        cmHistorical: true,
        radius: true,
    });
    const [inspector, setInspector] = useState<SelectedFeatureInspector | null>(null);
    const [mapCursor, setMapCursor] = useState<string | undefined>(undefined);

    const toggleLayer = (key: LayerKey) => {
        setVisibleLayers(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const allObservations = useMemo(
        () => [...emitMatches, ...marsMatches, ...cmHistoricalMatches],
        [emitMatches, marsMatches, cmHistoricalMatches]
    );

    const radiusGeoJson = useMemo<FeatureCollection>(() => {
        const circle = turf.circle(
            [selectedPlume.longitude, selectedPlume.latitude],
            searchRadiusKm,
            { steps: 64, units: 'kilometers' }
        );
        return { type: 'FeatureCollection', features: [circle] };
    }, [selectedPlume.latitude, selectedPlume.longitude, searchRadiusKm]);

    const originalPointGeoJson = useMemo<FeatureCollection>(
        () => ({
            type: 'FeatureCollection',
            features: [
                {
                    type: 'Feature',
                    geometry: {
                        type: 'Point',
                        coordinates: [selectedPlume.longitude, selectedPlume.latitude],
                    },
                    properties: {
                        id: selectedPlume.plumeId,
                        sourceLabel: 'Original Carbon Mapper Plume',
                        observationDate: selectedPlume.timestamp,
                        instrument: selectedPlume.instrumentLabel,
                        emissionRateKgHr: selectedPlume.emissionRateKgHr ?? null,
                        sourceRecordUrl: selectedPlume.originalSourceUrl,
                    },
                },
            ],
        }),
        [selectedPlume]
    );

    // Helper to generate dotted circular outline polygons around supporting observation coordinates (~0.35 km radius)
    const createCircularFeatureCollection = (
        observations: EvidenceObservation[],
        sourceKey: string
    ): FeatureCollection => {
        const features: Feature[] = [];
        for (const obs of observations) {
            const circ = turf.circle([obs.longitude, obs.latitude], 0.35, {
                steps: 32,
                units: 'kilometers',
                properties: {
                    id: obs.id,
                    sourceKey,
                    highlighted: obs.id === highlightedId,
                    dedup: Boolean(obs.deduplicatedAgainstSource1),
                },
            });
            features.push(circ);
        }
        return { type: 'FeatureCollection', features };
    };

    const emitCirclesGeoJson = useMemo(
        () => createCircularFeatureCollection(emitMatches, 'nasa_emit'),
        [emitMatches, highlightedId]
    );

    const marsCirclesGeoJson = useMemo(
        () => createCircularFeatureCollection(marsMatches, 'unep_mars'),
        [marsMatches, highlightedId]
    );

    const cmHistoricalCirclesGeoJson = useMemo(
        () => createCircularFeatureCollection(cmHistoricalMatches, 'cm_historical'),
        [cmHistoricalMatches, highlightedId]
    );

    const recenterMap = useCallback(() => {
        const map = mapRef.current;
        if (!map) return;

        const bboxCoords = turf.bbox(radiusGeoJson);
        map.fitBounds(
            [
                [bboxCoords[0], bboxCoords[1]],
                [bboxCoords[2], bboxCoords[3]],
            ],
            { padding: 48, duration: 500 }
        );
    }, [radiusGeoJson]);

    useEffect(() => {
        recenterMap();
    }, [recenterMap]);

    useEffect(() => {
        if (!highlightedId) return;
        const found = allObservations.find(o => o.id === highlightedId);
        if (!found) return;
        setInspector({
            id: found.id,
            sourceLabel: found.sourceLabel,
            observationDate: found.observationDate,
            instrument: found.instrument,
            distanceKm: found.distanceKm,
            emissionRateKgHr: found.emissionRateKgHr,
            enhancementMax: found.enhancementStats?.max ?? null,
            sourceRecordUrl: found.sourceRecordUrl,
            deduplicatedNote: found.deduplicationReason ?? null,
        });
        mapRef.current?.flyTo({
            center: [found.longitude, found.latitude],
            zoom: Math.max(mapRef.current.getZoom(), 11.5),
            duration: 450,
        });
    }, [highlightedId, allObservations]);

    const handleMapClick = useCallback(
        (e: MapLayerMouseEvent) => {
            const feature = e.features?.[0];
            if (!feature) {
                setInspector(null);
                onSelectObservation(null);
                return;
            }
            const id = String(feature.properties?.id || '');
            if (id === selectedPlume.plumeId) {
                onSelectObservation(null);
                setInspector({
                    id: selectedPlume.plumeId,
                    sourceLabel: 'Original Carbon Mapper Plume',
                    observationDate: selectedPlume.timestamp,
                    instrument: selectedPlume.instrumentLabel,
                    distanceKm: 0,
                    emissionRateKgHr: selectedPlume.emissionRateKgHr,
                    sourceRecordUrl: selectedPlume.originalSourceUrl,
                });
                return;
            }

            const obs = allObservations.find(o => o.id === id);
            if (obs) {
                onSelectObservation(obs);
                setInspector({
                    id: obs.id,
                    sourceLabel: obs.sourceLabel,
                    observationDate: obs.observationDate,
                    instrument: obs.instrument,
                    distanceKm: obs.distanceKm,
                    emissionRateKgHr: obs.emissionRateKgHr,
                    enhancementMax: obs.enhancementStats?.max ?? null,
                    sourceRecordUrl: obs.sourceRecordUrl,
                    deduplicatedNote: obs.deduplicationReason ?? null,
                });
            }
        },
        [allObservations, onSelectObservation, selectedPlume]
    );

    const handleMouseMove = useCallback((e: MapLayerMouseEvent) => {
        setMapCursor(e.features && e.features.length > 0 ? 'pointer' : undefined);
    }, []);

    const mapStyle = MAP_STYLES_CONFIG[basemap].url;
    const plumeRasterCoords = useMemo(() => {
        if (!selectedPlume.plumeBounds || !selectedPlume.plumePng) return null;
        const [minLon, minLat, maxLon, maxLat] = selectedPlume.plumeBounds;
        return [
            [minLon, maxLat],
            [maxLon, maxLat],
            [maxLon, minLat],
            [minLon, minLat],
        ] as [[number, number], [number, number], [number, number], [number, number]];
    }, [selectedPlume.plumeBounds, selectedPlume.plumePng]);

    return (
        <div className={styles.wrapper}>
            <div className={styles.mapStage}>
                <div className={styles.mapTopControls}>
                    <button
                        type='button'
                        className={classNames(styles.mapBtn, {
                            [styles.mapBtnActive]: basemap === 'og',
                        })}
                        onClick={() => setBasemap('og')}
                    >
                        Streets
                    </button>
                    <button
                        type='button'
                        className={classNames(styles.mapBtn, {
                            [styles.mapBtnActive]: basemap === 'satellite',
                        })}
                        onClick={() => setBasemap('satellite')}
                    >
                        Satellite
                    </button>
                    <button type='button' className={styles.mapBtn} onClick={recenterMap}>
                        Reset View ({searchRadiusKm} km)
                    </button>
                </div>

                <div className={styles.mapLegend} aria-hidden='true'>
                    <div className={styles.legendTitle}>Map Legend</div>
                    <div className={styles.legendItem}>
                        <span className={styles.legendSwatchRed} />
                        <span>Original Plume (Solid Red)</span>
                    </div>
                    <div className={styles.legendItem}>
                        <span className={styles.legendSwatchBlue} />
                        <span>NASA EMIT (Blue Dotted)</span>
                    </div>
                    <div className={styles.legendItem}>
                        <span className={styles.legendSwatchYellow} />
                        <span>UNEP MARS (Yellow Dotted)</span>
                    </div>
                    <div className={styles.legendItem}>
                        <span className={styles.legendSwatchPurple} />
                        <span>CM Historical (Purple Dotted)</span>
                    </div>
                </div>

                <ReactGlMap
                    ref={mapRef}
                    initialViewState={{
                        longitude: selectedPlume.longitude,
                        latitude: selectedPlume.latitude,
                        zoom: 11.5,
                    }}
                    style={{ width: '100%', height: '100%' }}
                    mapStyle={mapStyle as any}
                    attributionControl={false}
                    cursor={mapCursor}
                    interactiveLayerIds={INTERACTIVE_LAYER_IDS}
                    onClick={handleMapClick}
                    onMouseMove={handleMouseMove}
                    onLoad={recenterMap}
                    onError={() => {}}
                >
                    {visibleLayers.radius && (
                        <Source id='cmp-radius-src' type='geojson' data={radiusGeoJson}>
                            <Layer
                                id='cmp-radius-line'
                                type='line'
                                paint={{
                                    'line-color': '#475569',
                                    'line-width': 1.25,
                                    'line-dasharray': [4, 3],
                                }}
                            />
                        </Source>
                    )}

                    {/* NASA EMIT: Blue Dotted Circular Outline */}
                    {visibleLayers.emit && (
                        <Source id='cmp-emit-circles-src' type='geojson' data={emitCirclesGeoJson}>
                            <Layer
                                id='cmp-emit-circle-fill'
                                type='fill'
                                paint={{
                                    'fill-color': '#0284C7',
                                    'fill-opacity': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        0.2,
                                        0.06,
                                    ],
                                }}
                            />
                            <Layer
                                id='cmp-emit-circle-line'
                                type='line'
                                paint={{
                                    'line-color': '#0284C7',
                                    'line-width': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        2.5,
                                        1.75,
                                    ],
                                    'line-dasharray': [1, 2],
                                }}
                            />
                        </Source>
                    )}

                    {/* UNEP MARS: Yellow Dotted Circular Outline */}
                    {visibleLayers.mars && (
                        <Source id='cmp-mars-circles-src' type='geojson' data={marsCirclesGeoJson}>
                            <Layer
                                id='cmp-mars-circle-fill'
                                type='fill'
                                paint={{
                                    'fill-color': '#CA8A04',
                                    'fill-opacity': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        0.2,
                                        0.06,
                                    ],
                                }}
                            />
                            <Layer
                                id='cmp-mars-circle-line'
                                type='line'
                                paint={{
                                    'line-color': '#CA8A04',
                                    'line-width': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        2.5,
                                        1.75,
                                    ],
                                    'line-dasharray': [1, 2],
                                }}
                            />
                        </Source>
                    )}

                    {/* CM Historical: Purple Dotted Circular Outline */}
                    {visibleLayers.cmHistorical && (
                        <Source id='cmp-cm-circles-src' type='geojson' data={cmHistoricalCirclesGeoJson}>
                            <Layer
                                id='cmp-cm-circle-fill'
                                type='fill'
                                paint={{
                                    'fill-color': [
                                        'case',
                                        ['boolean', ['get', 'dedup'], false],
                                        '#94A3B8',
                                        '#9333EA',
                                    ],
                                    'fill-opacity': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        0.2,
                                        0.06,
                                    ],
                                }}
                            />
                            <Layer
                                id='cmp-cm-circle-line'
                                type='line'
                                paint={{
                                    'line-color': [
                                        'case',
                                        ['boolean', ['get', 'dedup'], false],
                                        '#94A3B8',
                                        '#9333EA',
                                    ],
                                    'line-width': [
                                        'case',
                                        ['boolean', ['get', 'highlighted'], false],
                                        2.5,
                                        1.75,
                                    ],
                                    'line-dasharray': [1, 2],
                                }}
                            />
                        </Source>
                    )}

                    {/* Original Carbon Mapper Plume Raster & Solid Red Outline */}
                    {visibleLayers.original && plumeRasterCoords && selectedPlume.plumePng && (
                        <Source
                            id='cmp-original-plume-raster'
                            type='image'
                            url={selectedPlume.plumePng}
                            coordinates={plumeRasterCoords}
                        >
                            <Layer
                                id='cmp-original-plume-raster-layer'
                                type='raster'
                                paint={{ 'raster-opacity': 0.85 }}
                            />
                        </Source>
                    )}

                    {visibleLayers.original && (
                        <Source id='cmp-original-pt-src' type='geojson' data={originalPointGeoJson}>
                            <Layer
                                id='cmp-original-point'
                                type='circle'
                                paint={{
                                    'circle-radius': 8.5,
                                    'circle-color': '#DC2626',
                                    'circle-stroke-color': '#FFFFFF',
                                    'circle-stroke-width': 2.5,
                                }}
                            />
                        </Source>
                    )}
                </ReactGlMap>

                {inspector && (
                    <div className={styles.inspectorCard} role='region' aria-label='Selected map feature details'>
                        <div className={styles.inspectorHeader}>
                            <div>
                                <div className={styles.inspectorSource}>{inspector.sourceLabel}</div>
                                <div className={styles.inspectorTitle}>{inspector.id}</div>
                            </div>
                            <button
                                type='button'
                                className={styles.closeBtn}
                                aria-label='Close feature details'
                                onClick={() => {
                                    setInspector(null);
                                    onSelectObservation(null);
                                }}
                            >
                                ×
                            </button>
                        </div>
                        <div className={styles.inspectorGrid}>
                            <div>
                                <span className={styles.inspectorLabel}>Observation Date</span>
                                <span>{inspector.observationDate ? inspector.observationDate.slice(0, 19).replace('T', ' ') + ' UTC' : 'N/A'}</span>
                            </div>
                            <div>
                                <span className={styles.inspectorLabel}>Instrument</span>
                                <span>{inspector.instrument}</span>
                            </div>
                            <div>
                                <span className={styles.inspectorLabel}>Distance from Target</span>
                                <span>{inspector.distanceKm !== null ? `${inspector.distanceKm} km` : 'Target (0 km)'}</span>
                            </div>
                            <div>
                                <span className={styles.inspectorLabel}>Emission / Signal</span>
                                <span>
                                    {inspector.emissionRateKgHr !== null
                                        ? `${Math.round(inspector.emissionRateKgHr).toLocaleString()} kg/hr`
                                        : inspector.enhancementMax !== null && inspector.enhancementMax !== undefined
                                          ? `Max ${Math.round(inspector.enhancementMax).toLocaleString()} ppm·m`
                                          : 'Not quantified'}
                                </span>
                            </div>
                        </div>
                        {inspector.deduplicatedNote && (
                            <p style={{ fontSize: 11, color: '#64748b', margin: '8px 0 0' }}>
                                {inspector.deduplicatedNote}
                            </p>
                        )}
                        <a
                            href={inspector.sourceRecordUrl}
                            target='_blank'
                            rel='noopener noreferrer'
                            className={styles.inspectorLink}
                        >
                            Open Original Record →
                        </a>
                    </div>
                )}
            </div>

            <aside className={styles.sidebar}>
                <h3 className={styles.sidebarTitle}>Comparison Layers</h3>
                <div className={styles.layerList}>
                    <label className={styles.layerRow}>
                        <span className={styles.layerLeft}>
                            <input
                                type='checkbox'
                                checked={visibleLayers.original}
                                onChange={() => toggleLayer('original')}
                            />
                            <span
                                className={classNames(styles.swatch, styles.swatchCircle)}
                                style={{ backgroundColor: '#DC2626' }}
                            />
                            <span className={styles.layerName}>Original CM Plume</span>
                        </span>
                        <span className={styles.layerCount}>1</span>
                    </label>

                    <label className={styles.layerRow}>
                        <span className={styles.layerLeft}>
                            <input
                                type='checkbox'
                                checked={visibleLayers.emit}
                                onChange={() => toggleLayer('emit')}
                            />
                            <span className={styles.swatch} style={{ backgroundColor: '#0284C7' }} />
                            <span className={styles.layerName}>NASA EMIT (Blue Dotted)</span>
                        </span>
                        <span className={styles.layerCount}>{emitMatches.length}</span>
                    </label>

                    <label className={styles.layerRow}>
                        <span className={styles.layerLeft}>
                            <input
                                type='checkbox'
                                checked={visibleLayers.mars}
                                onChange={() => toggleLayer('mars')}
                            />
                            <span
                                className={classNames(styles.swatch, styles.swatchCircle)}
                                style={{ backgroundColor: '#CA8A04' }}
                            />
                            <span className={styles.layerName}>UNEP MARS (Yellow Dotted)</span>
                        </span>
                        <span className={styles.layerCount}>{marsMatches.length}</span>
                    </label>

                    <label className={styles.layerRow}>
                        <span className={styles.layerLeft}>
                            <input
                                type='checkbox'
                                checked={visibleLayers.cmHistorical}
                                onChange={() => toggleLayer('cmHistorical')}
                            />
                            <span
                                className={classNames(styles.swatch, styles.swatchCircle)}
                                style={{ backgroundColor: '#9333EA' }}
                            />
                            <span className={styles.layerName}>CM Historical (Purple Dotted)</span>
                        </span>
                        <span className={styles.layerCount}>{cmHistoricalMatches.length}</span>
                    </label>

                    <label className={styles.layerRow}>
                        <span className={styles.layerLeft}>
                            <input
                                type='checkbox'
                                checked={visibleLayers.radius}
                                onChange={() => toggleLayer('radius')}
                            />
                            <span
                                className={styles.swatch}
                                style={{ border: '1.5px dashed #475569', backgroundColor: 'transparent' }}
                            />
                            <span className={styles.layerName}>Search Radius ({searchRadiusKm} km)</span>
                        </span>
                    </label>
                </div>

                <p className={styles.mapHint}>
                    Click any dotted circular boundary on the map to inspect feature details and source records. Muted slate circles in CM Historical represent EMIT overpasses deduplicated against NASA EMIT v2.
                </p>
            </aside>
        </div>
    );
};

export default ComparisonMap;
