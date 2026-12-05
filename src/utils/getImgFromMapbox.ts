import type { LngLatBoundsLike } from 'mapbox-gl';
import { DEFAULT_MAPBOX_STYLE_ID } from './globals';
import { SECRETS } from './secrets';

function lngLatToTile(lng: number, lat: number, zoom: number): { x: number; y: number } {
    const n = Math.pow(2, zoom);
    const x = Math.floor(((lng + 180) / 360) * n);
    const latRad = (lat * Math.PI) / 180;
    const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
    return {
        x: Math.max(0, Math.min(n - 1, x)),
        y: Math.max(0, Math.min(n - 1, y))
    };
}

export const getImgFromMapbox = (bbox: number[] | LngLatBoundsLike | null): string => {
    if (!bbox) return '';

    if (SECRETS.MAPBOX_TOKEN) {
        return `https://api.mapbox.com/styles/v1/${DEFAULT_MAPBOX_STYLE_ID}/static/[${bbox}]/150x150?access_token=${SECRETS.MAPBOX_TOKEN}&attribution=false&logo=false`;
    }

    if (Array.isArray(bbox) && bbox.length >= 4 && typeof bbox[0] === 'number') {
        const [west, south, east, north] = bbox as [number, number, number, number];
        const centerLng = (west + east) / 2;
        const centerLat = (south + north) / 2;
        const zoom = 14;
        const { x, y } = lngLatToTile(centerLng, centerLat, zoom);
        return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${zoom}/${y}/${x}`;
    }

    return '';
};
