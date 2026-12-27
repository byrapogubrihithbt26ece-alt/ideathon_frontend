import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { Outbreak } from '../../types/roles';

maplibregl.setWorkerUrl(maplibreWorkerUrl);

interface OutbreakClusterMapProps {
  outbreaks: readonly Outbreak[];
  selectedId: string | null;
  onSelect: (outbreak: Outbreak) => void;
  district: string;
}

const SEVERITY_COLOR: Record<Outbreak['severity'], string> = {
  high: '#BA1A1A',
  medium: '#D97706',
  low: '#1B4332',
};

/**
 * Interactive MapLibre GL map displaying village-level outbreaks only
 * (never exact farm coordinates) with severity-coded clustered markers.
 */
export default function OutbreakClusterMap({
  outbreaks,
  selectedId,
  onSelect,
  district,
}: OutbreakClusterMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const defaultCenter: [number, number] =
      district.toLowerCase() === 'samba' ? [75.08, 32.56] : [75.51, 32.39];

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          osm: {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm',
          },
        ],
      },
      center: defaultCenter,
      zoom: 10.5,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [district]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Group outbreaks by village to show simple village-level cluster badges
    const grouped = new Map<string, Outbreak[]>();
    for (const o of outbreaks) {
      const list = grouped.get(o.village) ?? [];
      list.push(o);
      grouped.set(o.village, list);
    }

    const bounds = new maplibregl.LngLatBounds();

    for (const [, items] of grouped.entries()) {
      const lead = items[0];
      const worstSeverity: Outbreak['severity'] = items.some((i) => i.severity === 'high')
        ? 'high'
        : items.some((i) => i.severity === 'medium')
          ? 'medium'
          : 'low';
      const isSelected = items.some((i) => i.id === selectedId);
      const color = lead.status === 'resolved' ? '#475249' : SEVERITY_COLOR[worstSeverity];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', `${lead.village}: ${items.length} outbreak(s)`);
      btn.style.width = isSelected ? '42px' : '34px';
      btn.style.height = isSelected ? '42px' : '34px';
      btn.style.borderRadius = '9999px';
      btn.style.border = isSelected ? '3px solid #E0A526' : '3px solid #ffffff';
      btn.style.background = color;
      btn.style.color = '#ffffff';
      btn.style.fontWeight = '700';
      btn.style.fontSize = '13px';
      btn.style.cursor = 'pointer';
      btn.style.boxShadow = '0 4px 12px rgba(0,0,0,0.35)';
      btn.textContent = String(items.length);
      btn.onclick = () => onSelect(lead);

      const marker = new maplibregl.Marker({ element: btn })
        .setLngLat([lead.approxLng, lead.approxLat])
        .addTo(map);
      markersRef.current.push(marker);
      bounds.extend([lead.approxLng, lead.approxLat]);
    }

    if (!bounds.isEmpty() && outbreaks.length > 0) {
      map.fitBounds(bounds, { padding: 64, maxZoom: 11.5, duration: 400 });
    }
  }, [outbreaks, selectedId, onSelect]);

  return (
    <div
      ref={containerRef}
      data-testid="outbreak-cluster-map"
      className="w-full h-[360px] sm:h-[420px] rounded-lg overflow-hidden"
    />
  );
}
