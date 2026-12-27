import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { VillageNode } from '../data/cropData';

if (typeof maplibregl.setWorkerUrl === 'function') {
  maplibregl.setWorkerUrl(maplibreWorkerUrl);
}

export const KATHUA_CENTER: [number, number] = [75.518, 32.3865];

function severityColor(level: VillageNode['riskLevel']): string {
  switch (level) {
    case 'high':
      return '#BA1A1A';
    case 'medium':
      return '#D97706';
    case 'safe':
      return '#1B4332';
    case 'hub':
    default:
      return '#274E3D';
  }
}

interface KathuaMapCanvasProps {
  villages: VillageNode[];
  selectedId: string;
  onSelectVillage: (village: VillageNode) => void;
  className?: string;
}

export default function KathuaMapCanvas({
  villages,
  selectedId,
  onSelectVillage,
  className = 'w-full h-full min-h-[320px]',
}: KathuaMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLButtonElement }>>(
    new Map(),
  );
  const onSelectRef = useRef(onSelectVillage);
  onSelectRef.current = onSelectVillage;

  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    try {
      const validVillages = villages.filter(
        (v) => Number.isFinite(v.lat) && Number.isFinite(v.lng),
      );
      const initialBounds =
        validVillages.length > 1
          ? validVillages.reduce(
              (b, v) => b.extend([v.lng, v.lat]),
              new maplibregl.LngLatBounds(),
            )
          : undefined;

      const map = new maplibregl.Map({
        container,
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
              minzoom: 0,
              maxzoom: 19,
            },
          ],
        },
        center: KATHUA_CENTER,
        zoom: 10.0,
        ...(initialBounds
          ? { bounds: initialBounds, fitBoundsOptions: { padding: 72, maxZoom: 11.5 } }
          : {}),
        attributionControl: { compact: true },
      });

      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
      map.on('error', () => {
        // Keep map usable even if individual OSM tiles are slow or blocked offline
      });
      if (initialBounds) {
        map.once('load', () => {
          map.fitBounds(initialBounds, { padding: 72, maxZoom: 11.5, duration: 0 });
        });
      }
      mapRef.current = map;

      return () => {
        markersRef.current.forEach(({ marker }) => marker.remove());
        markersRef.current.clear();
        map.remove();
        mapRef.current = null;
      };
    } catch (err) {
      setMapError(
        err instanceof Error
          ? `Interactive map could not start: ${err.message}`
          : 'Interactive map is unavailable on this device.',
      );
      return undefined;
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Remove stale markers
    const nextIds = new Set(villages.map((v) => v.id));
    markersRef.current.forEach((entry, id) => {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        markersRef.current.delete(id);
      }
    });

    villages.forEach((village) => {
      if (!Number.isFinite(village.lat) || !Number.isFinite(village.lng)) return;
      const color = severityColor(village.riskLevel);
      const isSelected = village.id === selectedId;
      const existing = markersRef.current.get(village.id);

      if (existing) {
        existing.marker.setLngLat([village.lng, village.lat]);
        existing.el.style.backgroundColor = color;
        existing.el.style.transform = isSelected ? 'scale(1.22)' : 'scale(1)';
        existing.el.style.boxShadow = isSelected
          ? `0 0 0 6px ${color}55, 0 4px 12px rgba(0,0,0,0.45)`
          : `0 0 0 3px ${color}33, 0 2px 8px rgba(0,0,0,0.35)`;
        existing.el.setAttribute('aria-pressed', String(isSelected));
        existing.el.setAttribute(
          'aria-label',
          `${village.name}: ${village.cases > 0 ? `${village.cases} active alerts` : 'Clean'} (${village.riskLabel})`,
        );
        existing.el.textContent = village.cases > 0 ? String(village.cases) : '';
        return;
      }

      const el = document.createElement('button');
      el.type = 'button';
      el.setAttribute('data-testid', `map-marker-${village.id}`);
      el.setAttribute('aria-pressed', String(isSelected));
      el.setAttribute(
        'aria-label',
        `${village.name}: ${village.cases > 0 ? `${village.cases} active alerts` : 'Clean'} (${village.riskLabel})`,
      );
      el.title = `${village.name} — ${village.threatSummary}`;
      el.style.width = '30px';
      el.style.height = '30px';
      el.style.borderRadius = '9999px';
      el.style.border = '3px solid #ffffff';
      el.style.backgroundColor = color;
      el.style.color = '#ffffff';
      el.style.fontFamily = 'Instrument Sans, sans-serif';
      el.style.fontSize = '11px';
      el.style.fontWeight = '700';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.cursor = 'pointer';
      el.style.transition = 'transform 150ms ease, box-shadow 150ms ease';
      el.style.transform = isSelected ? 'scale(1.22)' : 'scale(1)';
      el.style.boxShadow = isSelected
        ? `0 0 0 6px ${color}55, 0 4px 12px rgba(0,0,0,0.45)`
        : `0 0 0 3px ${color}33, 0 2px 8px rgba(0,0,0,0.35)`;
      el.textContent = village.cases > 0 ? String(village.cases) : '';

      el.addEventListener('click', (event) => {
        event.stopPropagation();
        onSelectRef.current(village);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([village.lng, village.lat])
        .addTo(map);

      markersRef.current.set(village.id, { marker, el });
    });
  }, [villages, selectedId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const selected = villages.find((v) => v.id === selectedId);
    if (!selected || !Number.isFinite(selected.lat) || !Number.isFinite(selected.lng)) {
      return;
    }
    map.easeTo({
      center: [selected.lng, selected.lat],
      duration: 450,
    });
  }, [selectedId, villages]);

  if (mapError) {
    return (
      <div
        role="alert"
        className={`${className} flex flex-col items-center justify-center gap-3 bg-[#141c16] text-[#f4f0e6] p-6 text-center`}
      >
        <span className="material-symbols-outlined text-[32px] text-[#E0A526]" aria-hidden="true">
          map
        </span>
        <p className="text-sm font-semibold">{mapError}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {villages.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => onSelectVillage(v)}
              className="px-3 py-1.5 rounded border border-white/25 text-xs font-semibold hover:border-[#E0A526] cursor-pointer"
            >
              {v.name} ({v.cases})
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-testid="kathua-maplibre-map"
      aria-label="Interactive OpenStreetMap of Kathua village outbreak clusters"
      className={className}
    />
  );
}
