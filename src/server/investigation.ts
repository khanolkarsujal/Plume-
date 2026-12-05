import * as turf from '@turf/turf';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import type { Geometry, MultiPolygon, Polygon } from 'geojson';
import fs from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import { z } from 'zod';
import type {
    ConclusionOutcome,
    EnhancementStats,
    EvidenceObservation,
    InvestigationConclusion,
    InvestigationRunResponse,
    MarsResponseStatus,
    SourceInvestigationResult,
} from '../types/investigation.types';

const NASA_GHGC_STAC_SEARCH_URL = 'https://earth.gov/eic/api/stac/ghgc/search';
const NASA_GHGC_COLLECTION_URL = 'https://earth.gov/eic/api/stac/ghgc/collections/emit-ch4plume-v2';
const NASA_GHGC_DOCS_URL =
    'https://us-ghg-center.github.io/ghgc-docs/user_data_notebooks/emit-ch4plume-v2_User_Notebook.html';
const NASA_CMR_EMIT_URL = 'https://cmr.earthdata.nasa.gov/search/granules.json';

const UNEP_MARS_PLATFORM_URL = 'https://methanedata.unep.org/';
const UNEP_MARS_DOWNLOAD_PAGE_URL = 'https://methanedata.unep.org/download-dataset';
const UNEP_MARS_CSV_ZIP_URL =
    'https://unepazeconomyadlsstorage.blob.core.windows.net/public/unep_methanedata_detected_plumes_csv.zip';

const EMIT_V2_END_ISO = '2025-09-22T20:49:33Z';
const MARS_CACHE_DIR = '/tmp/unep-mars-cache';
const MARS_ZIP_CACHE_PATH = path.join(MARS_CACHE_DIR, 'unep_methanedata_detected_plumes_csv.zip');
const MARS_META_CACHE_PATH = path.join(MARS_CACHE_DIR, 'meta.json');
const MARS_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export const InvestigateInputSchema = z.object({
    lat: z.coerce.number().finite().min(-90).max(90),
    lon: z.coerce.number().finite().min(-180).max(180),
    radiusKm: z.coerce.number().finite().min(0.5).max(50).default(5),
    timestamp: z.string().trim().min(4).max(64),
    plumeId: z.string().trim().min(1).max(120),
    sourceName: z.string().trim().max(140).optional().default(''),
    instrumentCode: z.string().trim().max(32).optional().default(''),
});

export type InvestigateInput = z.infer<typeof InvestigateInputSchema>;

function isSafeHttpUrl(url: string | null | undefined): string | null {
    if (!url || typeof url !== 'string') return null;
    try {
        const parsed = new URL(url.trim());
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
            return parsed.toString();
        }
    } catch {
        return null;
    }
    return null;
}

function buildSearchBbox(lat: number, lon: number, radiusKm: number): [number, number, number, number] {
    const latDelta = radiusKm / 111.32;
    const cosLat = Math.max(0.15, Math.abs(Math.cos((lat * Math.PI) / 180)));
    const lonDelta = radiusKm / (111.32 * cosLat);
    return [
        Math.max(-180, lon - lonDelta),
        Math.max(-90, lat - latDelta),
        Math.min(180, lon + lonDelta),
        Math.min(90, lat + latDelta),
    ];
}

function parseIsoMs(value: string | null | undefined): number | null {
    if (!value) return null;
    const trimmed = value.trim();
    const normalized =
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(trimmed) ? `${trimmed}Z` : trimmed;
    const ms = Date.parse(normalized);
    return Number.isFinite(ms) ? ms : null;
}

function computeTimeDeltaDays(obsIso: string, refIso: string): {
    days: number | null;
    relation: EvidenceObservation['temporalRelation'];
} {
    const obsMs = parseIsoMs(obsIso);
    const refMs = parseIsoMs(refIso);
    if (obsMs === null || refMs === null) return { days: null, relation: null };
    const diffMs = obsMs - refMs;
    const absDays = Math.abs(diffMs) / (1000 * 60 * 60 * 24);
    const roundedDays = Math.round((diffMs / (1000 * 60 * 60 * 24)) * 10) / 10;
    if (obsIso.slice(0, 10) === refIso.slice(0, 10) || absDays < 0.5) {
        return { days: roundedDays, relation: 'same_day' };
    }
    if (absDays <= 30) {
        return { days: roundedDays, relation: 'within_30_days' };
    }
    return {
        days: roundedDays,
        relation: diffMs < 0 ? 'historical_prior' : 'subsequent',
    };
}

function extractCompactUtcKey(value: string | null | undefined): string | null {
    if (!value) return null;
    const match = value.match(/(\d{4})[-]?(\d{2})[-]?(\d{2})[Tt](\d{2})[:]?(\d{2})[:]?(\d{2})/);
    if (!match) return null;
    return `${match[1]}${match[2]}${match[3]}T${match[4]}${match[5]}${match[6]}`;
}

function timestampsRepresentSameOverpass(
    tsA: string | null | undefined,
    idA: string | null | undefined,
    tsB: string | null | undefined,
    idB: string | null | undefined
): boolean {
    const keyA = extractCompactUtcKey(idA) || extractCompactUtcKey(tsA);
    const keyB = extractCompactUtcKey(idB) || extractCompactUtcKey(tsB);
    if (keyA && keyB && keyA === keyB) return true;
    const msA = parseIsoMs(tsA);
    const msB = parseIsoMs(tsB);
    if (msA !== null && msB !== null && Math.abs(msA - msB) <= 120_000) {
        return true;
    }
    return false;
}

function computeDistanceToGeometryKm(
    targetLon: number,
    targetLat: number,
    geometry: Geometry | null | undefined,
    fallbackBbox?: number[] | null
): { distanceKm: number; overlapsGeometry: boolean; centroidLon: number; centroidLat: number } {
    const targetPt = turf.point([targetLon, targetLat]);

    if (geometry && geometry.type === 'Point') {
        const [lon, lat] = geometry.coordinates;
        const d = turf.distance(targetPt, turf.point([lon, lat]), { units: 'kilometers' });
        return {
            distanceKm: Math.round(d * 100) / 100,
            overlapsGeometry: d <= 0.15,
            centroidLon: lon,
            centroidLat: lat,
        };
    }

    if (geometry && (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon')) {
        const polyFeature = turf.feature(geometry as Polygon | MultiPolygon);
        const centroid = turf.centroid(polyFeature);
        const [centroidLon, centroidLat] = centroid.geometry.coordinates;
        const inside = booleanPointInPolygon(targetPt, polyFeature);
        if (inside) {
            return { distanceKm: 0, overlapsGeometry: true, centroidLon, centroidLat };
        }

        let minKm = turf.distance(targetPt, centroid, { units: 'kilometers' });
        try {
            const line = turf.polygonToLine(polyFeature);
            if (line.type === 'Feature') {
                minKm = Math.min(minKm, turf.pointToLineDistance(targetPt, line as any, { units: 'kilometers' }));
            } else if (line.type === 'FeatureCollection') {
                for (const lf of line.features) {
                    minKm = Math.min(minKm, turf.pointToLineDistance(targetPt, lf as any, { units: 'kilometers' }));
                }
            }
        } catch {
            // Fall back to centroid distance
        }

        return {
            distanceKm: Math.round(minKm * 100) / 100,
            overlapsGeometry: false,
            centroidLon,
            centroidLat,
        };
    }

    if (fallbackBbox && fallbackBbox.length >= 4) {
        const [minLon, minLat, maxLon, maxLat] = fallbackBbox;
        const cLon = (minLon + maxLon) / 2;
        const cLat = (minLat + maxLat) / 2;
        const inside =
            targetLon >= minLon && targetLon <= maxLon && targetLat >= minLat && targetLat <= maxLat;
        const d = inside ? 0 : turf.distance(targetPt, turf.point([cLon, cLat]), { units: 'kilometers' });
        return {
            distanceKm: Math.round(d * 100) / 100,
            overlapsGeometry: inside,
            centroidLon: cLon,
            centroidLat: cLat,
        };
    }

    return { distanceKm: 9999, overlapsGeometry: false, centroidLon: targetLon, centroidLat: targetLat };
}

export async function investigateNasaEmit(input: InvestigateInput): Promise<SourceInvestigationResult> {
    const bbox = buildSearchBbox(input.lat, input.lon, input.radiusKm);
    const latWithinIssRange = Math.abs(input.lat) <= 52.1;
    const refMs = parseIsoMs(input.timestamp);
    const emitEndMs = parseIsoMs(EMIT_V2_END_ISO)!;
    const afterEmitV2Extent = refMs !== null && refMs > emitEndMs;

    const baseResult: Omit<SourceInvestigationResult, 'status' | 'statusReason' | 'matches'> = {
        sourceKey: 'nasa_emit',
        title: 'NASA EMIT (emit-ch4plume-v2)',
        summaryObservationDate: null,
        summaryDistanceKm: null,
        officialSourceUrl: NASA_GHGC_COLLECTION_URL,
        officialDocsUrl: NASA_GHGC_DOCS_URL,
        limitationsNote:
            'NASA EMIT flies on the ISS (coverage between ~52°N and ~52°S only, non-continuous sampling). The GHGC emit-ch4plume-v2 catalog spans 2022-08-10 to 2025-09-22 and provides methane column enhancement rasters (ppm·m), not precomputed emission flux rates (kg/hr).',
        coverageMetadata: {
            latWithinIssRange,
            temporalExtent: '2022-08-10 to 2025-09-22 UTC',
            afterEmitV2Extent,
            cmrOverpassCount: null,
        },
    };

    try {
        const stacPromise = fetch(NASA_GHGC_STAC_SEARCH_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/geo+json, application/json' },
            body: JSON.stringify({
                collections: ['emit-ch4plume-v2'],
                bbox,
                limit: 50,
            }),
            signal: AbortSignal.timeout(15000),
        });

        const cmrUrl = `${NASA_CMR_EMIT_URL}?short_name=EMITL2ARFL&bounding_box=${bbox.map(n => n.toFixed(4)).join(',')}&page_size=1`;
        const cmrPromise = fetch(cmrUrl, {
            headers: { accept: 'application/json' },
            signal: AbortSignal.timeout(10000),
        }).catch(() => null);

        const [stacRes, cmrRes] = await Promise.all([stacPromise, cmrPromise]);

        let cmrOverpassCount: number | null = null;
        if (cmrRes && cmrRes.ok) {
            const hitsHeader = cmrRes.headers.get('cmr-hits');
            if (hitsHeader !== null && /^\d+$/.test(hitsHeader)) {
                cmrOverpassCount = Number(hitsHeader);
            }
        }
        baseResult.coverageMetadata.cmrOverpassCount = cmrOverpassCount;

        if (!stacRes.ok) {
            return {
                ...baseResult,
                status: stacRes.status >= 500 || stacRes.status === 404 ? 'Data unavailable' : 'Search failed',
                statusReason: `NASA GHGC STAC returned HTTP ${stacRes.status}.`,
                matches: [],
            };
        }

        const stacJson = (await stacRes.json()) as { features?: any[] };
        const rawFeatures = Array.isArray(stacJson.features) ? stacJson.features : [];

        const matches: EvidenceObservation[] = [];
        for (const feature of rawFeatures) {
            const geom: Geometry | null =
                feature.geometry ?? feature.assets?.['ch4-plume-emissions']?.['proj:geometry'] ?? null;
            const featureBbox: [number, number, number, number] | null =
                Array.isArray(feature.bbox) && feature.bbox.length >= 4
                    ? [Number(feature.bbox[0]), Number(feature.bbox[1]), Number(feature.bbox[2]), Number(feature.bbox[3])]
                    : null;

            const spatial = computeDistanceToGeometryKm(input.lon, input.lat, geom, featureBbox);
            if (!spatial.overlapsGeometry && spatial.distanceKm > input.radiusKm) {
                continue;
            }

            const obsDate: string = feature.properties?.datetime || '';
            const temporal = computeTimeDeltaDays(obsDate, input.timestamp);

            const rasterBandStats = feature.assets?.['ch4-plume-emissions']?.['raster:bands']?.[0]?.statistics;
            const enhancementStats: EnhancementStats | null = rasterBandStats
                ? {
                      min: typeof rasterBandStats.minimum === 'number' ? rasterBandStats.minimum : null,
                      max: typeof rasterBandStats.maximum === 'number' ? rasterBandStats.maximum : null,
                      mean: typeof rasterBandStats.mean === 'number' ? rasterBandStats.mean : null,
                      validPercent:
                          typeof rasterBandStats.valid_percent === 'number' ? rasterBandStats.valid_percent : null,
                      unit: 'ppm·m',
                  }
                : null;

            const selfHref = Array.isArray(feature.links)
                ? feature.links.find((l: any) => l?.rel === 'self')?.href
                : null;
            const previewHref =
                feature.assets?.['rendered_preview_ch4-plume-emissions']?.href ??
                feature.assets?.['rendered_preview_dashboard']?.href ??
                null;
            const mapViewerHref = Array.isArray(feature.links)
                ? feature.links.find((l: any) => l?.rel === 'preview')?.href
                : null;

            const recordUrl =
                isSafeHttpUrl(selfHref) ||
                isSafeHttpUrl(mapViewerHref) ||
                `${NASA_GHGC_COLLECTION_URL}/items/${encodeURIComponent(String(feature.id || ''))}`;

            matches.push({
                id: String(feature.id),
                sourceKey: 'nasa_emit',
                sourceLabel: 'NASA EMIT (emit-ch4plume-v2)',
                observationDate: obsDate,
                latitude: spatial.centroidLat,
                longitude: spatial.centroidLon,
                distanceKm: spatial.distanceKm,
                overlapsGeometry: spatial.overlapsGeometry,
                instrument: 'EMIT',
                platform: 'International Space Station (ISS)',
                emissionRateKgHr: null,
                emissionUncertaintyKgHr: null,
                enhancementStats,
                geometry: geom,
                bbox: featureBbox,
                previewImageUrl: isSafeHttpUrl(previewHref),
                sourceRecordUrl: recordUrl,
                sceneOrTileId: String(feature.id),
                temporalRelation: temporal.relation,
                timeDeltaDays: temporal.days,
            });
        }

        matches.sort((a, b) => {
            if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
            return (parseIsoMs(b.observationDate) ?? 0) - (parseIsoMs(a.observationDate) ?? 0);
        });

        if (matches.length > 0) {
            const closest = matches[0];
            return {
                ...baseResult,
                status: 'Match found',
                statusReason: `${matches.length} NASA EMIT v2 plume complex${matches.length === 1 ? '' : 'es'} matched within ${input.radiusKm} km (${closest.overlapsGeometry ? 'overlapping plume footprint' : `${closest.distanceKm} km from plume`}).`,
                summaryObservationDate: closest.observationDate,
                summaryDistanceKm: closest.distanceKm,
                matches,
            };
        }

        if (!latWithinIssRange || cmrOverpassCount === 0) {
            const reason = !latWithinIssRange
                ? `Location (${input.lat.toFixed(3)}°) lies outside NASA EMIT's ISS orbital inclination (~±52° latitude); EMIT coverage is unavailable here.`
                : 'NASA Earthdata CMR shows zero EMIT L2A overpasses over this search area; EMIT coverage is unavailable at this location.';
            return {
                ...baseResult,
                status: 'No observation available',
                statusReason: reason,
                matches: [],
            };
        }

        const notMatchedReason = afterEmitV2Extent
            ? `EMIT overpassed this region (${cmrOverpassCount ?? 'verified'} L2A scenes on record), but no EMIT v2 plume complexes matched within ${input.radiusKm} km. Note: the selected detection (${input.timestamp.slice(0, 10)}) also postdates the emit-ch4plume-v2 catalog end date (2025-09-22).`
            : `NASA EMIT recorded ${cmrOverpassCount ?? 'multiple'} L2A reflectance overpasses over this area, but zero methane plume complexes in emit-ch4plume-v2 matched within ${input.radiusKm} km.`;

        return {
            ...baseResult,
            status: 'No matching observation',
            statusReason: notMatchedReason,
            matches: [],
        };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return {
            ...baseResult,
            status: 'Search failed',
            statusReason: `NASA EMIT STAC query failed: ${message}`,
            matches: [],
        };
    }
}

interface MarsPlumeRow {
    id_plume: string;
    source_name: string;
    satellite: string;
    tile_date: string;
    lat: number;
    lon: number;
    actionable: string;
    notified: string;
    country: string;
    sector: string;
    detection_institution: string;
    quantification_institution: string;
    tile: string;
    ch4_fluxrate: number | null;
    ch4_fluxrate_std: number | null;
    wind_speed: number | null;
    last_update: string;
    insert_date: string;
}

interface MarsSourceRow {
    source_name: string;
    source_type: string;
    persistency: number | null;
    persistency_category: string;
    n_plumes_detected: number | null;
    notified: string;
    feedback: string;
    feedback_operator: string;
    feedback_government: string;
}

interface MarsDatasetIndex {
    plumes: MarsPlumeRow[];
    sourcesByName: Map<string, MarsSourceRow>;
    maxTileDate: string;
    lastModified: string | null;
    fetchedAtMs: number;
    fromStaleCache: boolean;
}

let marsMemoryCache: MarsDatasetIndex | null = null;
let marsInFlightLoad: Promise<MarsDatasetIndex> | null = null;

function parseCsvRows(csvText: string): { headers: string[]; rows: string[][] } {
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentField = '';
    let inQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
        const ch = csvText[i];
        if (inQuotes) {
            if (ch === '"') {
                if (csvText[i + 1] === '"') {
                    currentField += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                currentField += ch;
            }
        } else if (ch === '"') {
            inQuotes = true;
        } else if (ch === ',') {
            currentRow.push(currentField);
            currentField = '';
        } else if (ch === '\r') {
            if (csvText[i + 1] === '\n') i++;
            currentRow.push(currentField);
            rows.push(currentRow);
            currentRow = [];
            currentField = '';
        } else if (ch === '\n') {
            currentRow.push(currentField);
            rows.push(currentRow);
            currentRow = [];
            currentField = '';
        } else {
            currentField += ch;
        }
    }

    if (currentField.length > 0 || currentRow.length > 0) {
        currentRow.push(currentField);
        rows.push(currentRow);
    }

    if (rows.length === 0) return { headers: [], rows: [] };
    const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').trim());
    return { headers, rows: rows.slice(1) };
}

function toNullableNumber(value: string | undefined): number | null {
    if (!value || value.trim() === '') return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
}

async function parseMarsZipBuffer(
    zipBuffer: Buffer,
    lastModified: string | null,
    fetchedAtMs: number,
    fromStaleCache: boolean
): Promise<MarsDatasetIndex> {
    const zip = await JSZip.loadAsync(zipBuffer);
    const plumesEntry = zip.file('unep_methanedata_detected_plumes.csv');
    const sourcesEntry = zip.file('unep_methanedata_detected_sources.csv');
    if (!plumesEntry) {
        throw new Error('Official UNEP MARS archive missing unep_methanedata_detected_plumes.csv');
    }

    const [plumesText, sourcesText] = await Promise.all([
        plumesEntry.async('string'),
        sourcesEntry ? sourcesEntry.async('string') : Promise.resolve(''),
    ]);

    const sourcesByName = new Map<string, MarsSourceRow>();
    if (sourcesText) {
        const parsedSources = parseCsvRows(sourcesText);
        const idx = Object.fromEntries(parsedSources.headers.map((h, i) => [h, i]));
        for (const r of parsedSources.rows) {
            const name = r[idx.source_name]?.trim();
            if (!name) continue;
            sourcesByName.set(name, {
                source_name: name,
                source_type: r[idx.source_type]?.trim() || '',
                persistency: toNullableNumber(r[idx.persistency]),
                persistency_category: r[idx.persistency_category]?.trim() || '',
                n_plumes_detected: toNullableNumber(r[idx.n_plumes_detected]),
                notified: r[idx.notified]?.trim() || '',
                feedback: r[idx.feedback]?.trim() || '',
                feedback_operator: r[idx.feedback_operator]?.trim() || '',
                feedback_government: r[idx.feedback_government]?.trim() || '',
            });
        }
    }

    const parsedPlumes = parseCsvRows(plumesText);
    const pIdx = Object.fromEntries(parsedPlumes.headers.map((h, i) => [h, i]));
    const plumes: MarsPlumeRow[] = [];
    let maxTileDate = '';

    for (const r of parsedPlumes.rows) {
        const lat = toNullableNumber(r[pIdx.lat]);
        const lon = toNullableNumber(r[pIdx.lon]);
        const idPlume = r[pIdx.id_plume]?.trim();
        if (lat === null || lon === null || !idPlume) continue;
        const tileDate = r[pIdx.tile_date]?.trim() || '';
        if (tileDate > maxTileDate) maxTileDate = tileDate;

        plumes.push({
            id_plume: idPlume,
            source_name: r[pIdx.source_name]?.trim() || '',
            satellite: r[pIdx.satellite]?.trim() || '',
            tile_date: tileDate,
            lat,
            lon,
            actionable: r[pIdx.actionable]?.trim() || '',
            notified: r[pIdx.notified]?.trim() || '',
            country: r[pIdx.country]?.trim() || '',
            sector: r[pIdx.sector]?.trim() || '',
            detection_institution: r[pIdx.detection_institution]?.trim() || '',
            quantification_institution: r[pIdx.quantification_institution]?.trim() || '',
            tile: r[pIdx.tile]?.trim() || '',
            ch4_fluxrate: toNullableNumber(r[pIdx.ch4_fluxrate]),
            ch4_fluxrate_std: toNullableNumber(r[pIdx.ch4_fluxrate_std]),
            wind_speed: toNullableNumber(r[pIdx.wind_speed]),
            last_update: r[pIdx.last_update]?.trim() || '',
            insert_date: r[pIdx.insert_date]?.trim() || '',
        });
    }

    return {
        plumes,
        sourcesByName,
        maxTileDate,
        lastModified,
        fetchedAtMs,
        fromStaleCache,
    };
}

async function getMarsDatasetIndex(): Promise<MarsDatasetIndex> {
    const now = Date.now();
    if (marsMemoryCache && now - marsMemoryCache.fetchedAtMs < MARS_CACHE_TTL_MS) {
        return marsMemoryCache;
    }

    if (marsInFlightLoad) return marsInFlightLoad;

    marsInFlightLoad = (async () => {
        try {
            try {
                const metaRaw = await fs.readFile(MARS_META_CACHE_PATH, 'utf-8');
                const meta = JSON.parse(metaRaw) as { fetchedAtMs: number; lastModified: string | null };
                if (now - meta.fetchedAtMs < MARS_CACHE_TTL_MS) {
                    const buf = await fs.readFile(MARS_ZIP_CACHE_PATH);
                    const parsed = await parseMarsZipBuffer(buf, meta.lastModified, meta.fetchedAtMs, false);
                    marsMemoryCache = parsed;
                    return parsed;
                }
            } catch {
                // Disk cache absent or stale
            }

            const res = await fetch(UNEP_MARS_CSV_ZIP_URL, {
                headers: { accept: 'application/zip, application/octet-stream' },
                signal: AbortSignal.timeout(45000),
            });
            if (!res.ok) {
                throw new Error(`HTTP ${res.status} fetching official UNEP MARS CSV archive`);
            }
            const lastModified = res.headers.get('last-modified');
            const zipBuffer = Buffer.from(await res.arrayBuffer());

            try {
                await fs.mkdir(MARS_CACHE_DIR, { recursive: true });
                await fs.writeFile(MARS_ZIP_CACHE_PATH, zipBuffer);
                await fs.writeFile(
                    MARS_META_CACHE_PATH,
                    JSON.stringify({ fetchedAtMs: now, lastModified })
                );
            } catch {
                // Non-fatal
            }

            const parsed = await parseMarsZipBuffer(zipBuffer, lastModified, now, false);
            marsMemoryCache = parsed;
            return parsed;
        } catch (err) {
            try {
                const metaRaw = await fs.readFile(MARS_META_CACHE_PATH, 'utf-8');
                const meta = JSON.parse(metaRaw) as { fetchedAtMs: number; lastModified: string | null };
                const buf = await fs.readFile(MARS_ZIP_CACHE_PATH);
                const parsed = await parseMarsZipBuffer(buf, meta.lastModified, meta.fetchedAtMs, true);
                marsMemoryCache = parsed;
                return parsed;
            } catch {
                throw err;
            }
        } finally {
            marsInFlightLoad = null;
        }
    })();

    return marsInFlightLoad;
}

export async function investigateUnepMars(
    input: InvestigateInput,
    emitMatches: EvidenceObservation[] = []
): Promise<SourceInvestigationResult> {
    const baseMeta = {
        officialSourceUrl: UNEP_MARS_PLATFORM_URL,
        officialDocsUrl: UNEP_MARS_DOWNLOAD_PAGE_URL,
        limitationsNote:
            'UNEP IMEO MARS data carries an approximate 30-day public-release delay before newly detected plumes appear in the official downloadable CSV/GeoJSON archive. Because the web portal sits behind bot protection, queries run against the official UNEP Azure public CSV archive.',
    };

    try {
        const index = await getMarsDatasetIndex();
        const [minLon, minLat, maxLon, maxLat] = buildSearchBbox(input.lat, input.lon, input.radiusKm);
        const targetPt = turf.point([input.lon, input.lat]);

        const refMs = parseIsoMs(input.timestamp);
        const maxMarsMs = parseIsoMs(index.maxTileDate);
        const plumeAfterMarsReleaseWindow =
            refMs !== null && maxMarsMs !== null && refMs > maxMarsMs;

        const matches: EvidenceObservation[] = [];

        for (const row of index.plumes) {
            if (row.lat < minLat || row.lat > maxLat || row.lon < minLon || row.lon > maxLon) continue;
            const dKm = turf.distance(targetPt, turf.point([row.lon, row.lat]), { units: 'kilometers' });
            if (dKm > input.radiusKm) continue;

            const srcMeta = row.source_name ? index.sourcesByName.get(row.source_name) : undefined;
            const obsIso = row.tile_date.endsWith('Z') ? row.tile_date : `${row.tile_date}Z`;
            const temporal = computeTimeDeltaDays(obsIso, input.timestamp);

            const satUpper = row.satellite.toUpperCase();
            const isSameSelectedObs =
                ((satUpper.includes('EMIT') && input.instrumentCode === 'emi') ||
                    (satUpper.includes('TANAGER') && input.instrumentCode === 'tan')) &&
                timestampsRepresentSameOverpass(obsIso, row.tile, input.timestamp, input.plumeId);

            const matchingEmit = satUpper.includes('EMIT')
                ? emitMatches.find(em =>
                      timestampsRepresentSameOverpass(obsIso, row.tile, em.observationDate, em.id)
                  )
                : undefined;

            const responseStatus: MarsResponseStatus = {
                actionable: row.actionable || null,
                notified: row.notified || null,
                sourceNotified: srcMeta?.notified || null,
                feedback: srcMeta?.feedback || null,
                feedbackOperator: srcMeta?.feedback_operator || null,
                feedbackGovernment: srcMeta?.feedback_government || null,
                persistencyCategory: srcMeta?.persistency_category || null,
                persistency: srcMeta?.persistency ?? null,
                sourceType: srcMeta?.source_type || null,
                marsSourceName: row.source_name || null,
            };

            const dedupNote = isSameSelectedObs
                ? `Matches the same ${row.satellite} overpass as the selected Screen 1 plume (${input.plumeId}).`
                : matchingEmit
                  ? `Derived from the same NASA EMIT overpass (${matchingEmit.id}) already listed in Source 1.`
                  : null;

            matches.push({
                id: row.id_plume,
                sourceKey: 'unep_mars',
                sourceLabel: 'UNEP IMEO MARS',
                observationDate: obsIso,
                latitude: row.lat,
                longitude: row.lon,
                distanceKm: Math.round(dKm * 100) / 100,
                overlapsGeometry: dKm <= 0.15,
                instrument: row.satellite || 'MARS Satellite Sensor',
                platform: row.detection_institution || 'UNEP IMEO MARS',
                emissionRateKgHr: row.ch4_fluxrate,
                emissionUncertaintyKgHr: row.ch4_fluxrate_std,
                responseStatus,
                geometry: { type: 'Point', coordinates: [row.lon, row.lat] },
                sourceRecordUrl: UNEP_MARS_PLATFORM_URL,
                sceneOrTileId: row.tile || row.source_name || row.id_plume,
                deduplicatedAgainstSource1: Boolean(matchingEmit || isSameSelectedObs),
                deduplicationReason: dedupNote,
                temporalRelation: temporal.relation,
                timeDeltaDays: temporal.days,
            });
        }

        matches.sort((a, b) => {
            if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
            return (parseIsoMs(b.observationDate) ?? 0) - (parseIsoMs(a.observationDate) ?? 0);
        });

        const coverageMetadata = {
            totalMarsPlumesIndexed: index.plumes.length,
            totalMarsSourcesIndexed: index.sourcesByName.size,
            datasetMaxTileDate: index.maxTileDate,
            datasetLastModified: index.lastModified,
            plumeInReleaseDelayWindow: plumeAfterMarsReleaseWindow,
            fromStaleCache: index.fromStaleCache,
        };

        if (matches.length > 0) {
            const closest = matches[0];
            const independentCount = matches.filter(m => !m.deduplicatedAgainstSource1).length;
            const delaySuffix = plumeAfterMarsReleaseWindow
                ? ` Note: selected plume (${input.timestamp.slice(0, 10)}) is newer than the latest public MARS archive date (${index.maxTileDate.slice(0, 10)}) due to the ~30-day release lag, so these reflect prior/historical MARS records at this site.`
                : '';
            return {
                sourceKey: 'unep_mars',
                title: 'UNEP IMEO MARS',
                ...baseMeta,
                status: 'Match found',
                statusReason: `${matches.length} UNEP MARS plume record${matches.length === 1 ? '' : 's'} found within ${input.radiusKm} km (${independentCount} independent of Source 1/selected overpass).${delaySuffix}`,
                summaryObservationDate: closest.observationDate,
                summaryDistanceKm: closest.distanceKm,
                coverageMetadata,
                matches: matches.slice(0, 100),
            };
        }

        if (plumeAfterMarsReleaseWindow) {
            return {
                sourceKey: 'unep_mars',
                title: 'UNEP IMEO MARS',
                ...baseMeta,
                status: 'No observation available',
                statusReason: `Selected detection (${input.timestamp.slice(0, 10)}) falls within UNEP MARS's ~30-day public-release delay (latest public archive record is ${index.maxTileDate.slice(0, 10)}), and no prior MARS detections exist within ${input.radiusKm} km.`,
                summaryObservationDate: null,
                summaryDistanceKm: null,
                coverageMetadata,
                matches: [],
            };
        }

        return {
            sourceKey: 'unep_mars',
            title: 'UNEP IMEO MARS',
            ...baseMeta,
            status: 'No matching observation',
            statusReason: `Searched ${index.plumes.length.toLocaleString()} official UNEP MARS records (through ${index.maxTileDate.slice(0, 10)}); zero MARS detections matched within ${input.radiusKm} km.`,
            summaryObservationDate: null,
            summaryDistanceKm: null,
            coverageMetadata,
            matches: [],
        };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return {
            sourceKey: 'unep_mars',
            title: 'UNEP IMEO MARS',
            ...baseMeta,
            status: 'Data unavailable',
            statusReason: `Could not load official UNEP MARS public archive: ${message}`,
            summaryObservationDate: null,
            summaryDistanceKm: null,
            coverageMetadata: {
                archiveUrl: UNEP_MARS_CSV_ZIP_URL,
            },
            matches: [],
        };
    }
}

export async function investigateCarbonMapperHistorical(
    input: InvestigateInput,
    upstreamBase: string,
    serverToken: string | undefined,
    emitMatches: EvidenceObservation[] = []
): Promise<SourceInvestigationResult> {
    const [minLon, minLat, maxLon, maxLat] = buildSearchBbox(input.lat, input.lon, input.radiusKm);
    const targetPt = turf.point([input.lon, input.lat]);

    const baseMeta = {
        officialSourceUrl: 'https://api.carbonmapper.org/api/v1/docs',
        officialDocsUrl: 'https://api.carbonmapper.org/api/v1/stac/',
        limitationsNote:
            'Historical observations come from Carbon Mapper L3A/L4A methane catalogs (Tanager, EMIT, AVIRIS-NG, GAO). Any EMIT ("emi") plume sharing the same overpass as Source 1 (NASA EMIT emit-ch4plume-v2) is flagged and excluded from the independent count to prevent double-counting.',
    };

    try {
        const headers = new Headers({ accept: 'application/json' });
        if (serverToken) headers.set('authorization', `Bearer ${serverToken}`);

        const annotatedUrl = new URL(`${upstreamBase}/catalog/plumes/annotated`);
        annotatedUrl.searchParams.append('bbox', String(minLon));
        annotatedUrl.searchParams.append('bbox', String(minLat));
        annotatedUrl.searchParams.append('bbox', String(maxLon));
        annotatedUrl.searchParams.append('bbox', String(maxLat));
        annotatedUrl.searchParams.set('plume_gas', 'CH4');
        annotatedUrl.searchParams.set('limit', '100');

        const stacScenePromise = fetch(`${upstreamBase}/stac/search`, {
            method: 'POST',
            headers: new Headers({
                'content-type': 'application/json',
                accept: 'application/geo+json, application/json',
                ...(serverToken ? { authorization: `Bearer ${serverToken}` } : {}),
            }),
            body: JSON.stringify({
                collections: ['l2b-ch4'],
                bbox: [minLon, minLat, maxLon, maxLat],
                limit: 1,
            }),
            signal: AbortSignal.timeout(12000),
        }).catch(() => null);

        const plumesPromise = fetch(annotatedUrl.toString(), {
            headers,
            signal: AbortSignal.timeout(15000),
        });

        const [plumesRes, stacRes] = await Promise.all([plumesPromise, stacScenePromise]);

        let totalScenesInArea: number | null = null;
        if (stacRes && stacRes.ok) {
            const stacJson = (await stacRes.json()) as { numberMatched?: number; context?: { matched?: number } };
            totalScenesInArea =
                typeof stacJson.numberMatched === 'number'
                    ? stacJson.numberMatched
                    : typeof stacJson.context?.matched === 'number'
                      ? stacJson.context.matched
                      : null;
        }

        if (!plumesRes.ok) {
            return {
                sourceKey: 'cm_historical',
                title: 'Carbon Mapper Historical',
                ...baseMeta,
                status: plumesRes.status >= 500 ? 'Data unavailable' : 'Search failed',
                statusReason: `Carbon Mapper catalog API returned HTTP ${plumesRes.status}.`,
                summaryObservationDate: null,
                summaryDistanceKm: null,
                coverageMetadata: { totalScenesInArea },
                matches: [],
            };
        }

        const json = (await plumesRes.json()) as { items?: any[]; bbox_count?: number };
        const items = Array.isArray(json.items) ? json.items : [];

        const matches: EvidenceObservation[] = [];
        let deduplicatedCount = 0;

        for (const item of items) {
            const plumeId = String(item.plume_id || item.id || '');
            if (!plumeId || plumeId === input.plumeId) continue;

            const coords = item.geometry_json?.coordinates;
            if (!Array.isArray(coords) || coords.length < 2) continue;
            const lon = Number(coords[0]);
            const lat = Number(coords[1]);
            if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

            const dKm = turf.distance(targetPt, turf.point([lon, lat]), { units: 'kilometers' });
            if (dKm > input.radiusKm) continue;

            const obsDate = String(item.scene_timestamp || '');
            const temporal = computeTimeDeltaDays(obsDate, input.timestamp);
            const instrumentCode = String(item.instrument || '');
            const isEmitInstrument =
                instrumentCode.toLowerCase() === 'emi' ||
                String(item.platform || '').toUpperCase().includes('EMIT');

            const matchedEmit = isEmitInstrument
                ? emitMatches.find(em =>
                      timestampsRepresentSameOverpass(obsDate, plumeId, em.observationDate, em.id)
                  )
                : undefined;

            if (matchedEmit) deduplicatedCount++;

            const boundsArr =
                Array.isArray(item.plume_bounds) && item.plume_bounds.length >= 4
                    ? ([
                          Number(item.plume_bounds[0]),
                          Number(item.plume_bounds[1]),
                          Number(item.plume_bounds[2]),
                          Number(item.plume_bounds[3]),
                      ] as [number, number, number, number])
                    : null;

            matches.push({
                id: plumeId,
                sourceKey: 'cm_historical',
                sourceLabel: 'Carbon Mapper Historical',
                observationDate: obsDate,
                latitude: lat,
                longitude: lon,
                distanceKm: Math.round(dKm * 100) / 100,
                overlapsGeometry: dKm <= 0.15,
                instrument: instrumentCode || 'unknown',
                platform: item.platform || null,
                emissionRateKgHr: typeof item.emission_auto === 'number' ? item.emission_auto : null,
                emissionUncertaintyKgHr:
                    typeof item.emission_uncertainty_auto === 'number'
                        ? item.emission_uncertainty_auto
                        : null,
                detectionQuality:
                    item.plume_quality ?? item.sensitivity_mode ?? item.status ?? null,
                geometry: { type: 'Point', coordinates: [lon, lat] },
                bbox: boundsArr,
                previewImageUrl: isSafeHttpUrl(item.plume_png),
                sourceRecordUrl: `https://api.carbonmapper.org/api/v1/catalog/plume/${encodeURIComponent(plumeId)}`,
                sceneOrTileId: item.scene_id || null,
                deduplicatedAgainstSource1: Boolean(matchedEmit),
                deduplicationReason: matchedEmit
                    ? `Same EMIT overpass as NASA EMIT observation ${matchedEmit.id} (Source 1); excluded from independent tally to prevent double-counting.`
                    : null,
                temporalRelation: temporal.relation,
                timeDeltaDays: temporal.days,
            });
        }

        matches.sort((a, b) => {
            if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
            return (parseIsoMs(b.observationDate) ?? 0) - (parseIsoMs(a.observationDate) ?? 0);
        });

        const independentMatches = matches.filter(m => !m.deduplicatedAgainstSource1);
        const coverageMetadata = {
            totalScenesInArea,
            bboxCountReturned: typeof json.bbox_count === 'number' ? json.bbox_count : items.length,
            totalOtherPlumesInRadius: matches.length,
            deduplicatedAgainstSource1Count: deduplicatedCount,
            independentHistoricalCount: independentMatches.length,
        };

        if (independentMatches.length > 0) {
            const closest = independentMatches[0];
            return {
                sourceKey: 'cm_historical',
                title: 'Carbon Mapper Historical',
                ...baseMeta,
                status: 'Match found',
                statusReason: `${independentMatches.length} independent historical Carbon Mapper detection${independentMatches.length === 1 ? '' : 's'} within ${input.radiusKm} km${deduplicatedCount > 0 ? ` (${deduplicatedCount} EMIT overlap${deduplicatedCount === 1 ? '' : 's'} deduplicated against Source 1)` : ''}.`,
                summaryObservationDate: closest.observationDate,
                summaryDistanceKm: closest.distanceKm,
                coverageMetadata,
                matches,
            };
        }

        if (matches.length > 0 && deduplicatedCount === matches.length) {
            return {
                sourceKey: 'cm_historical',
                title: 'Carbon Mapper Historical',
                ...baseMeta,
                status: 'No matching observation',
                statusReason: `${deduplicatedCount} nearby Carbon Mapper EMIT plume${deduplicatedCount === 1 ? ' matches' : 's match'} the exact overpass already counted in Source 1 (NASA EMIT); zero additional independent historical detections within ${input.radiusKm} km.`,
                summaryObservationDate: null,
                summaryDistanceKm: null,
                coverageMetadata,
                matches,
            };
        }

        if (totalScenesInArea !== null && totalScenesInArea <= 1) {
            return {
                sourceKey: 'cm_historical',
                title: 'Carbon Mapper Historical',
                ...baseMeta,
                status: 'No observation available',
                statusReason: `Carbon Mapper STAC records only ${totalScenesInArea} scene overpass over this bounding box, with no additional historical observations available for comparison.`,
                summaryObservationDate: null,
                summaryDistanceKm: null,
                coverageMetadata,
                matches: [],
            };
        }

        return {
            sourceKey: 'cm_historical',
            title: 'Carbon Mapper Historical',
            ...baseMeta,
            status: 'No matching observation',
            statusReason: `Searched Carbon Mapper catalog (${totalScenesInArea ?? 'multiple'} scenes in region); no other CH4 plumes detected within ${input.radiusKm} km of the selected plume.`,
            summaryObservationDate: null,
            summaryDistanceKm: null,
            coverageMetadata,
            matches: [],
        };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        return {
            sourceKey: 'cm_historical',
            title: 'Carbon Mapper Historical',
            ...baseMeta,
            status: 'Search failed',
            statusReason: `Carbon Mapper historical search failed: ${message}`,
            summaryObservationDate: null,
            summaryDistanceKm: null,
            coverageMetadata: {},
            matches: [],
        };
    }
}

export function buildInvestigationConclusion(
    nasaEmit: SourceInvestigationResult,
    unepMars: SourceInvestigationResult,
    cmHistorical: SourceInvestigationResult
): InvestigationConclusion {
    const emitIndependent = nasaEmit.matches;
    const marsIndependent = unepMars.matches.filter(m => !m.deduplicatedAgainstSource1);
    const cmIndependent = cmHistorical.matches.filter(m => !m.deduplicatedAgainstSource1);

    const deduplicatedCount =
        unepMars.matches.filter(m => m.deduplicatedAgainstSource1).length +
        cmHistorical.matches.filter(m => m.deduplicatedAgainstSource1).length;

    const independentExternalCount = emitIndependent.length + marsIndependent.length;
    const independentHistoricalCount = cmIndependent.length;
    const totalSupportingCount = independentExternalCount + independentHistoricalCount;

    const supportingObservationIds = [
        ...emitIndependent.map(m => m.id),
        ...marsIndependent.map(m => m.id),
        ...cmIndependent.map(m => m.id),
    ];

    const unavailableOrFailedCount = [nasaEmit, unepMars, cmHistorical].filter(
        s =>
            s.status === 'No observation available' ||
            s.status === 'Data unavailable' ||
            s.status === 'Search failed'
    ).length;

    let outcome: ConclusionOutcome;
    let explanation: string;

    if (totalSupportingCount === 0) {
        if (unavailableOrFailedCount >= 2) {
            outcome = 'Insufficient data for comparison.';
            explanation =
                'At least two comparison sources lacked coverage, fell inside public-release delay windows, or were unreachable for this location and date, leaving insufficient independent evidence to confirm or refute recurrence.';
        } else {
            outcome = 'No matching observation found.';
            explanation =
                'Independent searches across NASA EMIT v2, UNEP IMEO MARS, and Carbon Mapper historical archives returned zero corroborating detections within the search radius.';
        }
    } else if (
        independentExternalCount >= 2 ||
        (independentExternalCount >= 1 && independentHistoricalCount >= 1)
    ) {
        outcome = 'Multiple observations support the detection.';
        explanation = `Found ${emitIndependent.length} NASA EMIT v2 observation(s), ${marsIndependent.length} independent UNEP MARS observation(s), and ${cmIndependent.length} independent historical Carbon Mapper detection(s) within the search area.${deduplicatedCount > 0 ? ` (${deduplicatedCount} overlapping EMIT record(s) were deduplicated and not double-counted.)` : ''}`;
    } else if (independentExternalCount === 1) {
        outcome = 'One additional observation supports the detection.';
        const srcName = emitIndependent.length === 1 ? 'NASA EMIT (emit-ch4plume-v2)' : 'UNEP IMEO MARS';
        explanation = `One independent external observation from ${srcName} spatially aligns with the selected plume within the search radius.${deduplicatedCount > 0 ? ` (${deduplicatedCount} overlapping EMIT record(s) were deduplicated.)` : ''}`;
    } else {
        outcome = 'Historical observations indicate recurring emissions.';
        explanation = `No additional NASA EMIT or UNEP MARS matches were found, but ${cmIndependent.length} independent historical Carbon Mapper detection(s) at this site indicate recurring emissions across separate overpasses.`;
    }

    return {
        outcome,
        explanation,
        supportingObservationIds,
        independentExternalCount,
        independentHistoricalCount,
        deduplicatedCount,
        groundInspectionDisclaimer:
            'Agreement across satellite or remote-sensing datasets does not prove an active facility leak. On-site ground-level inspection (OGI/LDAR or field measurement) is required for physical confirmation.',
    };
}

export async function runFullInvestigation(
    input: InvestigateInput,
    upstreamBase: string,
    serverToken: string | undefined
): Promise<InvestigationRunResponse> {
    const nasaEmit = await investigateNasaEmit(input);
    const [unepMars, cmHistorical] = await Promise.all([
        investigateUnepMars(input, nasaEmit.matches),
        investigateCarbonMapperHistorical(input, upstreamBase, serverToken, nasaEmit.matches),
    ]);

    const conclusion = buildInvestigationConclusion(nasaEmit, unepMars, cmHistorical);

    return {
        selectedPlume: {
            plumeId: input.plumeId,
            sourceName: input.sourceName,
            latitude: input.lat,
            longitude: input.lon,
            timestamp: input.timestamp,
            instrumentCode: input.instrumentCode,
        },
        searchRadiusKm: input.radiusKm,
        investigatedAt: new Date().toISOString(),
        sources: {
            nasaEmit,
            unepMars,
            cmHistorical,
        },
        conclusion,
        sourceReferences: [
            { label: 'Carbon Mapper API Docs', url: 'https://api.carbonmapper.org/api/v1/docs' },
            { label: 'Carbon Mapper STAC API', url: 'https://api.carbonmapper.org/api/v1/stac/' },
            { label: 'NASA EMIT v2 STAC Collection', url: NASA_GHGC_COLLECTION_URL },
            { label: 'NASA EMIT v2 Notebook Docs', url: NASA_GHGC_DOCS_URL },
            { label: 'UNEP IMEO MARS Platform', url: UNEP_MARS_PLATFORM_URL },
            { label: 'UNEP MARS Public Datasets', url: UNEP_MARS_DOWNLOAD_PAGE_URL },
        ],
        dataAvailabilityAndLimitations: [
            nasaEmit.limitationsNote,
            unepMars.limitationsNote,
            cmHistorical.limitationsNote,
        ],
    };
}
