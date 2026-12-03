import { Info, Minus, Plus } from 'lucide-react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatUtcDate, toGeoJsonLngLat } from '../lib/format';
import type { Detection, Stage } from '../lib/types';
import { StageBadge } from '../ui/StageBadge';
import { STAGE_ORDER, STAGE_STYLES, StageGlyph } from '../ui/StageGlyph';

interface DetectionMapProps {
  detections: Detection[];
  hoveredId: string | null;
  onHoverChange: (id: string | null) => void;
  onSelect: (id: string) => void;
  loading: boolean;
}

function getMarkerSvgString(stage: Stage, highlighted: boolean): string {
  const size = highlighted ? 20 : 14;
  let shape = '';
  switch (stage) {
    case 'Indication':
      shape = `<circle cx="12" cy="12" r="8" fill="currentColor" stroke="var(--bg-card)" stroke-width="2.5" />`;
      break;
    case 'Confirmation':
      shape = `<polygon points="12,2.5 21.5,12 12,21.5 2.5,12" fill="currentColor" stroke="var(--bg-card)" stroke-width="2.2" />`;
      break;
    case 'Repair':
      shape = `<rect x="4" y="4" width="16" height="16" fill="currentColor" stroke="var(--bg-card)" stroke-width="2.2" />`;
      break;
    case 'Validation':
      shape = `<polygon points="12,3 21,20 3,20" fill="currentColor" stroke="var(--bg-card)" stroke-width="2.2" />`;
      break;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${shape}</svg>`;
}

export function DetectionMap({
  detections,
  hoveredId,
  onHoverChange,
  onSelect,
  loading,
}: DetectionMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<
    Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>
  >(new Map());
  const [legendOpen, setLegendOpen] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [fallbackZoom, setFallbackZoom] = useState(1);

  const hoveredDetection =
    detections.find((d) => d.id === hoveredId) ?? null;

  useEffect(() => {
    if (loading || webglUnavailable || !containerRef.current || mapRef.current) {
      return;
    }

    try {
      const map = new maplibregl.Map({
        container: containerRef.current,
        style: {
          version: 8,
          sources: {
            osm: {
              type: 'raster',
              tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '&copy; OpenStreetMap contributors',
            },
          },
          layers: [
            {
              id: 'osm-tiles',
              type: 'raster',
              source: 'osm',
              paint: {
                'raster-saturation': -0.8,
                'raster-brightness-min': 0.15,
              },
            },
          ],
        },
        center: [-103.5, 34.0],
        zoom: 3.8,
        attributionControl: false,
      });

      map.on('error', (event) => {
        if (!map.loaded() && event?.error?.message?.toLowerCase().includes('webgl')) {
          setWebglUnavailable(true);
        }
      });

      mapRef.current = map;
    } catch {
      setWebglUnavailable(true);
    }

    return () => {
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [loading, webglUnavailable]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || loading || webglUnavailable) return;

    markersRef.current.forEach(({ marker }) => marker.remove());
    markersRef.current.clear();

    if (detections.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();

    detections.forEach((detection) => {
      const lngLat = toGeoJsonLngLat(detection);
      bounds.extend(lngLat);

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute(
        'aria-label',
        `${detection.id}, stage ${detection.stage}, observed ${formatUtcDate(detection.observedAtUtc)}`,
      );
      el.className = [
        'flex items-center justify-center rounded-full p-1 transition-transform cursor-pointer focus-visible:outline-none',
        STAGE_STYLES[detection.stage].textClass,
        detection.hasSimulatedEntries
          ? 'border-[1.5px] border-dashed border-ink bg-surface-card/70'
          : '',
      ].join(' ');
      el.innerHTML = getMarkerSvgString(detection.stage, false);

      el.addEventListener('mouseenter', () => onHoverChange(detection.id));
      el.addEventListener('mouseleave', () => onHoverChange(null));
      el.addEventListener('focus', () => onHoverChange(detection.id));
      el.addEventListener('blur', () => onHoverChange(null));
      el.addEventListener('click', () => onSelect(detection.id));

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat(lngLat)
        .addTo(map);

      markersRef.current.set(detection.id, { marker, el });
    });

    if (detections.length === 1) {
      map.easeTo({
        center: toGeoJsonLngLat(detections[0]),
        zoom: 7,
        duration: 0,
      });
    } else {
      map.fitBounds(bounds, { padding: 56, maxZoom: 7, duration: 0 });
    }
  }, [detections, loading, webglUnavailable, onHoverChange, onSelect]);

  useEffect(() => {
    markersRef.current.forEach(({ el }, id) => {
      const detection = detections.find((d) => d.id === id);
      if (!detection) return;
      const isHighlighted = id === hoveredId;
      el.innerHTML = getMarkerSvgString(detection.stage, isHighlighted);
      if (isHighlighted) {
        el.style.boxShadow = '0 0 0 3px var(--accent)';
        el.style.zIndex = '10';
      } else {
        el.style.boxShadow = 'none';
        el.style.zIndex = '1';
      }
    });
  }, [detections, hoveredId]);

  const fallbackPoints = useMemo(() => {
    if (detections.length === 0) return [];
    const lons = detections.map((d) => toGeoJsonLngLat(d)[0]);
    const lats = detections.map((d) => toGeoJsonLngLat(d)[1]);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const lonSpan = Math.max(maxLon - minLon, 2);
    const latSpan = Math.max(maxLat - minLat, 2);

    return detections.map((d) => {
      const [lon, lat] = toGeoJsonLngLat(d);
      const rawX = ((lon - minLon) / lonSpan) * 76 + 12;
      const rawY = (1 - (lat - minLat) / latSpan) * 70 + 15;
      const cx = 50 + (rawX - 50) * fallbackZoom;
      const cy = 50 + (rawY - 50) * fallbackZoom;
      return { detection: d, leftPct: cx, topPct: cy };
    });
  }, [detections, fallbackZoom]);

  if (loading) {
    return (
      <div className="flex h-[420px] flex-col items-center justify-center rounded-lg border border-line bg-surface-soft p-6 text-center sm:h-[560px]">
        <div
          className="mb-3 h-6 w-6 animate-spin rounded-full border-2 border-accent border-t-transparent"
          aria-hidden="true"
        />
        <p className="text-[15px] font-medium text-ink">
          Loading public detections...
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[400px] overflow-hidden rounded-lg border border-line bg-surface-soft sm:h-[560px]">
      {!webglUnavailable ? (
        <div
          ref={containerRef}
          className="h-full w-full"
          aria-label="Map of public methane plume detections"
        />
      ) : (
        <div
          role="region"
          aria-label="Map of public methane plume detections (coordinate fallback)"
          className="relative h-full w-full overflow-hidden bg-surface-soft"
        >
          <svg
            aria-hidden="true"
            className="h-full w-full text-line"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            {[20, 40, 60, 80].map((pos) => (
              <g key={pos}>
                <line
                  x1={pos}
                  y1={0}
                  x2={pos}
                  y2={100}
                  stroke="currentColor"
                  strokeWidth="0.25"
                />
                <line
                  x1={0}
                  y1={pos}
                  x2={100}
                  y2={pos}
                  stroke="currentColor"
                  strokeWidth="0.25"
                />
              </g>
            ))}
          </svg>
          {fallbackPoints.map(({ detection, leftPct, topPct }) => {
            const isHighlighted = detection.id === hoveredId;
            return (
              <button
                key={detection.id}
                type="button"
                onClick={() => onSelect(detection.id)}
                onMouseEnter={() => onHoverChange(detection.id)}
                onMouseLeave={() => onHoverChange(null)}
                onFocus={() => onHoverChange(detection.id)}
                onBlur={() => onHoverChange(null)}
                aria-label={`${detection.id}, stage ${detection.stage}, observed ${formatUtcDate(detection.observedAtUtc)}`}
                style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full p-1 cursor-pointer ${
                  STAGE_STYLES[detection.stage].textClass
                } ${
                  detection.hasSimulatedEntries
                    ? 'border-[1.5px] border-dashed border-ink bg-surface-card/80'
                    : ''
                } ${isHighlighted ? 'z-10 ring-2 ring-accent' : 'z-[1]'}`}
              >
                <StageGlyph
                  stage={detection.stage}
                  size={isHighlighted ? 20 : 14}
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Approximate locations chip */}
      <div className="pointer-events-auto absolute left-3 top-3 z-10 max-w-[280px] rounded-full border border-info-line bg-info-bg px-3 py-1 text-[13px] font-medium text-info-text shadow-sm">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Approximate locations</span>
        </span>
      </div>

      {/* Hover / keyboard focus popover */}
      {hoveredDetection && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute right-3 top-3 z-10 max-w-[260px] rounded-xl border border-line bg-surface-card p-3 shadow-md"
        >
          <div className="mb-1">
            <StageBadge stage={hoveredDetection.stage} />
          </div>
          <p className="font-mono text-[14px] font-medium text-ink break-all">
            {hoveredDetection.id}
          </p>
          <p className="mt-1 text-[13px] text-ink-muted">
            Observed {formatUtcDate(hoveredDetection.observedAtUtc)} &middot;{' '}
            {hoveredDetection.instrument}
          </p>
        </div>
      )}

      {/* Legend (desktop always visible, phone collapsible) */}
      <div className="pointer-events-auto absolute bottom-3 left-3 z-10">
        <button
          type="button"
          onClick={() => setLegendOpen((prev) => !prev)}
          aria-expanded={legendOpen}
          className="mb-1.5 rounded border border-line-strong bg-surface-card px-2.5 py-1 text-[13px] font-medium text-ink shadow-sm sm:hidden"
        >
          {legendOpen ? 'Hide legend' : 'Legend'}
        </button>

        <div
          className={`${
            legendOpen ? 'block' : 'hidden'
          } rounded-lg border border-line bg-surface-card/95 p-3 text-[13px] text-ink shadow-sm sm:block`}
        >
          <p className="mb-2 font-semibold text-ink">Lifecycle stage</p>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            {STAGE_ORDER.map((stage) => (
              <li key={stage} className="flex items-center gap-1.5">
                <span className={STAGE_STYLES[stage].textClass}>
                  <StageGlyph stage={stage} size={12} />
                </span>
                <span>{stage}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex items-center gap-2 border-t border-line pt-2 text-[13px] text-ink-muted">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 rounded-full border-[1.5px] border-dashed border-ink"
            />
            <span>Dashed ring: stage entries are simulated</span>
          </div>
        </div>
      </div>

      {/* Zoom controls + Basemap attribution */}
      <div className="pointer-events-auto absolute bottom-3 right-3 z-10 flex flex-col items-end gap-2">
        <div className="flex flex-col overflow-hidden rounded border border-line-strong bg-surface-card shadow-sm">
          <button
            type="button"
            onClick={() => {
              if (!webglUnavailable) {
                mapRef.current?.zoomIn();
              } else {
                setFallbackZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(1))));
              }
            }}
            aria-label="Zoom in"
            className="flex h-9 w-9 items-center justify-center border-b border-line text-ink hover:bg-surface-soft"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!webglUnavailable) {
                mapRef.current?.zoomOut();
              } else {
                setFallbackZoom((z) => Math.max(0.6, Number((z - 0.2).toFixed(1))));
              }
            }}
            aria-label="Zoom out"
            className="flex h-9 w-9 items-center justify-center text-ink hover:bg-surface-soft"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="rounded bg-surface-card/90 px-2 py-0.5 text-[13px] text-ink-muted">
          Basemap: &copy; OpenStreetMap contributors
        </p>
      </div>
    </div>
  );
}
