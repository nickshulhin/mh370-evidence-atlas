import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MlMap,
  NavigationControl,
  AttributionControl,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import type { BasemapId, ChapterId } from '../types';
import type { AtlasData } from '../lib/data';
import { BASEMAP_SETTINGS, loadBasemapStyle } from '../lib/mapStyle';
import { haversineKm } from '../lib/geo';
import { LAST_RADAR } from '../lib/time';
import {
  activeArcAt,
  getAircraftState,
  positionAt,
  progressPathAt,
} from '../lib/state';

// MapLibre v6 ships its worker as a separate ESM file. Give Vite an explicit, bundled URL
// so the worker loads in both dev and production builds.
setWorkerUrl(maplibreWorkerUrl);

export interface MapSelection {
  type: 'debris' | 'excluded' | 'radar' | 'ping' | 'search' | 'sea-state' | 'estimate' | 'current' | 'crash-site';
  layerId: string;
  properties: Record<string, any>;
  lngLat: [number, number];
}

export interface ViewRequest {
  key: number;
  type: 'bounds' | 'center';
  bounds?: [[number, number], [number, number]];
  center?: [number, number];
  zoom?: number;
  maxZoom?: number;
}

interface MapViewProps {
  data: AtlasData;
  chapter: ChapterId;
  time: number;
  layers: Record<string, boolean>;
  basemap: BasemapId;
  selectedDebrisId: string | null;
  selectedCrashSiteId: string | null;
  viewRequest: ViewRequest | null;
  onMapSelect: (sel: MapSelection) => void;
  onUserInteract?: () => void;
}

// Filed flight plan waypoints from the Safety Investigation Report (section 2.2.5 / AIP Malaysia).
const FILED_WAYPOINTS: { name: string; lat: number; lon: number }[] = [
  { name: 'PIBOS', lat: 3 + 20.5 / 60, lon: 102 + 3.1 / 60 },
  { name: 'IKUKO', lat: 5 + 45.2 / 60, lon: 103 + 13.4 / 60 },
  { name: 'IGARI', lat: 6 + 56.2 / 60, lon: 103 + 35.1 / 60 },
  { name: 'BITOD', lat: 7 + 15.4 / 60, lon: 104 + 7.1 / 60 },
  { name: 'TSN', lat: 10 + 49.0 / 60, lon: 106 + 38.7 / 60 },
  { name: 'BMT', lat: 12 + 40.0 / 60, lon: 108 + 7.4 / 60 },
  { name: 'PCA', lat: 13 + 57.4 / 60, lon: 109 + 2.5 / 60 },
  { name: 'BUNTA', lat: 16 + 50.0 / 60, lon: 109 + 23.7 / 60 },
  { name: 'IKELA', lat: 18 + 39.7 / 60, lon: 112 + 14.7 / 60 },
  { name: 'IDOSI', lat: 19.0, lon: 112.5 },
  { name: 'CH', lat: 22 + 13.2 / 60, lon: 114 + 1.8 / 60 },
  { name: 'BEKOL', lat: 22 + 32.5 / 60, lon: 114 + 8.0 / 60 },
  { name: 'YIN', lat: 24 + 11.4 / 60, lon: 113 + 24.9 / 60 },
  { name: 'VYK', lat: 39 + 11.7 / 60, lon: 116 + 34.3 / 60 },
];
const KUL: [number, number] = [101.7099, 2.7456];
const PEK: [number, number] = [116.5975, 40.0799];

const TIER_COLORS: Record<string, string> = {
  confirmed: '#ffb454',
  'almost certain': '#ffd166',
  'highly likely': '#8fe3c0',
  likely: '#9cc7ff',
};

const RADAR_SHORT: Record<string, string> = {
  'Malaysian military air defence radar (RMAF) (Malaysia)': 'RMAF air-defence radar (site approx.)',
  'Kota Bharu terminal approach radar (DCA) (Malaysia)': 'Kota Bharu approach radar',
  'Medan ATC radar (Indonesia)': 'Medan ATC radar',
  'Indonesian Air Force radar, Lhokseumawe (Aceh) (Indonesia)': 'Lhokseumawe military radar',
  'Indonesian air defence radar, Sabang (Pulau Weh) (Indonesia)': 'Sabang air-defence radar',
  'Andaman and Nicobar Command radars (Port Blair) (India)': 'Port Blair (Andaman) radars',
  'Andaman and Nicobar Command radars (Car Nicobar) (India)': 'Car Nicobar radars',
  'Royal Thai Air Force radar, Surat Thani (Thailand)': 'Surat Thani radar',
  'Ho Chi Minh SSR, Tan Son Nhat (Viet Nam)': 'Ho Chi Minh SSR · Tan Son Nhat',
  'Ho Chi Minh SSR, Ca Mau (Viet Nam)': 'Ho Chi Minh SSR · Ca Mau',
  'ADS-B ground station, Con Son island (Viet Nam)': 'ADS-B · Con Son',
  'Maldives airport and military radars (Maldives)': 'Maldives radars',
};

function makeIconData(kind: 'plane' | 'arrow' | 'satellite'): ImageData {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#fff';
  if (kind === 'plane') {
    ctx.translate(32, 32);
    ctx.scale(1.02, 1.02);
    ctx.translate(-32, -32);
    ctx.beginPath();
    ctx.moveTo(32, 3);
    ctx.lineTo(36.5, 23);
    ctx.lineTo(59, 35.5);
    ctx.lineTo(59, 41.5);
    ctx.lineTo(36.5, 34.5);
    ctx.lineTo(35.5, 52);
    ctx.lineTo(45, 59);
    ctx.lineTo(45, 63);
    ctx.lineTo(32, 59);
    ctx.lineTo(19, 63);
    ctx.lineTo(19, 59);
    ctx.lineTo(28.5, 52);
    ctx.lineTo(27.5, 34.5);
    ctx.lineTo(5, 41.5);
    ctx.lineTo(5, 35.5);
    ctx.lineTo(27.5, 23);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'arrow') {
    // Arrow pointing north (up); rotated by icon-rotate.
    ctx.beginPath();
    ctx.moveTo(32, 5);
    ctx.lineTo(47, 55);
    ctx.lineTo(32, 45);
    ctx.lineTo(17, 55);
    ctx.closePath();
    ctx.fill();
  } else {
    // simple satellite glyph: body + solar wings
    ctx.fillRect(26, 22, 12, 22);
    ctx.fillRect(4, 25, 18, 13);
    ctx.fillRect(42, 25, 18, 13);
    ctx.beginPath();
    ctx.moveTo(32, 16);
    ctx.lineTo(40, 22);
    ctx.lineTo(24, 22);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 50, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  return ctx.getImageData(0, 0, size, size);
}

function clipArcFeatures(arcs: AtlasData['arcs']) {
  return {
    type: 'FeatureCollection' as const,
    features: arcs.features.map((f) => {
      const parts: [number, number][][] = f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [f.geometry.coordinates];
      const clipped: [number, number][][] = [];
      for (const part of parts) {
        let cur: [number, number][] = [];
        for (const c of part as [number, number][]) {
          const keep = c[1] <= -5 && c[0] >= 18 && c[0] <= 118;
          if (keep) cur.push(c);
          else {
            if (cur.length > 1) clipped.push(cur);
            cur = [];
          }
        }
        if (cur.length > 1) clipped.push(cur);
      }
      return {
        type: 'Feature' as const,
        geometry: { type: 'MultiLineString' as const, coordinates: clipped },
        properties: { ...f.properties },
      };
    }),
  };
}

function buildArcMarkers(arc7: AtlasData['arc7']) {
  const ref = arc7.features.find((f) => f.properties.layer === 'arc7-atsb-reference') ?? arc7.features[0];
  const coords: [number, number][] = ref.geometry.coordinates;
  const lats = [-25, -30, -33, -35.6, -38, -40];
  const features = [];
  for (const lat of lats) {
    for (let i = 1; i < coords.length; i++) {
      const [x0, y0] = coords[i - 1];
      const [x1, y1] = coords[i];
      if ((y0 - lat) * (y1 - lat) <= 0 && y0 !== y1) {
        const lon = x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0);
        features.push({
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [lon, lat] },
          properties: { label: `${Math.abs(lat)}°S` },
        });
        break;
      }
    }
  }
  return { type: 'FeatureCollection' as const, features };
}

function groupDebris(data: AtlasData) {
  const groups = new Map<string, any[]>();
  for (const f of data.debris.features) {
    const [lon, lat] = f.geometry.coordinates;
    const key = `${lon.toFixed(3)},${lat.toFixed(3)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(f);
  }
  const features: any[] = [];
  for (const arr of groups.values()) {
    const f0 = arr[0];
    const tierOrder = ['confirmed', 'almost certain', 'highly likely', 'likely'];
    const tier = arr
      .map((f) => f.properties.tier)
      .sort((a, b) => tierOrder.indexOf(a) - tierOrder.indexOf(b))[0];
    features.push({
      type: 'Feature',
      geometry: f0.geometry,
      properties: {
        ...f0.properties,
        ids: arr.map((f) => f.properties.id),
        count: arr.length,
        tier,
        label: arr.length > 1 ? `×${arr.length}` : f0.properties.num,
        place: f0.properties.place,
      },
    });
  }
  return { type: 'FeatureCollection' as const, features };
}

function emptyFC() {
  return { type: 'FeatureCollection' as const, features: [] as any[] };
}

function getPadding() {
  const w = window.innerWidth;
  if (w > 1180) return { top: 84, bottom: 142, left: 386, right: 400 };
  return { top: 72, bottom: 196, left: 16, right: 16 };
}

export default function MapView({
  data,
  chapter,
  time,
  layers,
  basemap,
  selectedDebrisId,
  selectedCrashSiteId,
  viewRequest,
  onMapSelect,
  onUserInteract,
}: MapViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const [loaded, setLoaded] = useState(false);
  const callbacksRef = useRef({ onMapSelect, onUserInteract });
  callbacksRef.current.onMapSelect = onMapSelect;
  callbacksRef.current.onUserInteract = onUserInteract;

  const prepared = useMemo(() => {
    const arcs = clipArcFeatures(data.arcs);
    const arcMarkers = buildArcMarkers(data.arc7);
    const debrisGroups = groupDebris(data);

    const planned: any[] = [];
    const plannedPts: [number, number][] = [KUL, ...FILED_WAYPOINTS.map((w) => [w.lon, w.lat] as [number, number]), PEK];
    planned.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: plannedPts },
      properties: { kind: 'planned' },
    });

    const waypointFeatures: any[] = [
      { type: 'Feature', geometry: { type: 'Point', coordinates: KUL }, properties: { name: 'KUL', kind: 'airport', sub: 'Kuala Lumpur International' } },
      { type: 'Feature', geometry: { type: 'Point', coordinates: PEK }, properties: { name: 'PEK', kind: 'airport', sub: 'Beijing Capital International' } },
      ...FILED_WAYPOINTS.map((w) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [w.lon, w.lat] },
        properties: { name: w.name, kind: 'filed' },
      })),
      ...data.flight.file.waypoints
        .filter((w) => ['VAMPI', 'MEKAR', 'NILAM', 'IGOGU', 'GUNIP', 'VENLI', 'KADAX', 'ABTOK', 'GOLUD'].includes(w.name) && w.lat != null && w.lon != null)
        .map((w) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [w.lon, w.lat] },
          properties: { name: w.name, kind: 'n571' },
        })),
    ];

    const track = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: data.flight.observedPath },
          properties: { kind: 'track' },
        },
      ],
    };

    const lastFix = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [96.3408, 6.5777] },
          properties: { kind: 'last-fix' },
        },
      ],
    };

    // Debris features & drift linkage
    const located = data.debrisItems.filter((d) => d.lat != null && d.lon != null);
    const driftFeatures = data.drift.features
      .filter((f) => f.properties.typical)
      .map((f) => {
        const coords: [number, number][] = f.geometry.coordinates;
        const last = coords[coords.length - 1];
        let bestId: string | null = null;
        let bestD = Infinity;
        for (const d of located) {
          const dist = haversineKm(last, [d.lon as number, d.lat as number]);
          if (dist < bestD) {
            bestD = dist;
            bestId = d.id;
          }
        }
        return {
          type: 'Feature' as const,
          geometry: f.geometry,
          properties: { ...f.properties, debrisId: bestId, typical: true },
        };
      });
    const drift = { type: 'FeatureCollection' as const, features: driftFeatures };

    // Search polygons
    const atsb = {
      type: 'FeatureCollection' as const,
      features: data.atsb.features.map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          searchId: 'underwater',
          layer: 'atsb-coverage',
          what: 'ATSB-led underwater search: all sonar coverage, 2014–2017',
          method: 'official',
          source: 'Geoscience Australia / Governments of Australia, Malaysia and PRC (CC BY 4.0); simplified by MH370 Open Search Map',
        },
      })),
    };
    const oi2018 = {
      type: 'FeatureCollection' as const,
      features: data.oi2018.features.map((f) => ({
        ...f,
        properties: { ...f.properties, searchId: 'oi2018', layer: 'oi-2018-coverage' },
      })),
    };
    const oi2025 = {
      type: 'FeatureCollection' as const,
      features: data.oi2025.features.map((f) => ({
        ...f,
        properties: { ...f.properties, searchId: 'oi2025', layer: 'oi-2025-zone' },
      })),
    };

    const estimates = {
      type: 'FeatureCollection' as const,
      features: [
        ...data.estimatesOfficial.features.map((f) => ({
          ...f,
          properties: { ...f.properties, tier: 'official' },
        })),
        ...data.estimatesIndependent.features.map((f) => ({
          ...f,
          properties: {
            ...f.properties,
            tier: 'independent',
            short:
              f.properties.id === 'ulich-2020-lep'
                ? 'Ulich et al. 2020'
                : f.properties.id === 'blelly-marchand-2023'
                  ? 'Blelly & Marchand 2023'
                  : f.properties.id === 'hardy-2015-refined'
                    ? 'Hardy 2015'
                    : f.properties.id === 'nesterov-2018-drift'
                      ? 'Nesterov 2018'
                      : '',
          },
        })),
      ],
    };

    const radars = {
      type: 'FeatureCollection' as const,
      features: data.radars.features.map((f) => ({
        ...f,
        properties: {
          ...f.properties,
          short: RADAR_SHORT[f.properties.what] ?? f.properties.what,
        },
      })),
    };

    const currents = {
      type: 'FeatureCollection' as const,
      features: data.currents.features,
    };

    const crashPolygonLabels = {
      type: 'FeatureCollection' as const,
      features: data.crashSites.features
        .filter((f) => f.geometry.type === 'Polygon' && Array.isArray(f.properties.center))
        .map((f) => ({
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: f.properties.center },
          properties: { ...f.properties },
        })),
    };

    return {
      arcs, arcMarkers, debrisGroups, planned, waypointFeatures, track, lastFix, drift,
      atsb, oi2018, oi2025, estimates, radars, currents, crashPolygonLabels,
    };
  }, [data]);

  // Refs for latest values needed inside map event handlers.
  const stateRef = useRef({ time, layers, chapter, selectedDebrisId, basemap });
  stateRef.current = { time, layers, chapter, selectedDebrisId, basemap };

  // -------------------------------------------------------------------------
  // Initialise map once
  // -------------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;

    loadBasemapStyle()
      .then((style) => {
        if (cancelled || !containerRef.current) return;
        map = new MlMap({
          container: containerRef.current,
          style,
          center: [99.2, 4.4],
          zoom: 4.3,
          minZoom: 1.4,
          maxZoom: 12.5,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
          touchPitch: false,
          cooperativeGestures: false,
          renderWorldCopies: true,
        });
        mapRef.current = map;
        const m = map;
        if (import.meta.env.DEV) (window as any).__mh370Map = m;
        m.touchZoomRotate.disableRotation();
        m.addControl(new NavigationControl({ showCompass: false, visualizePitch: false }), 'top-right');
        m.addControl(new AttributionControl({ compact: true }), 'bottom-right');
        // Mark the camera as user-moved on real gestures so automatic framing does not fight the user.
        m.on('dragstart', () => callbacksRef.current.onUserInteract?.());
        m.on('zoomstart', (ev: any) => { if (ev?.originalEvent) callbacksRef.current.onUserInteract?.(); });
        m.on('rotatestart', () => callbacksRef.current.onUserInteract?.());

        m.on('load', () => {
      // Icons (SDF so they can be recoloured by data-driven expressions)
      for (const [id, kind] of [['icon-plane', 'plane'], ['icon-arrow', 'arrow'], ['icon-satellite', 'satellite']] as const) {
        if (!m.hasImage(id)) m.addImage(id, makeIconData(kind), { sdf: true });
      }

      const addSource = (id: string, source: any) => m.addSource(id, { type: 'geojson', data: source });

      addSource('search-atsb', prepared.atsb as any);
      addSource('search-oi2018', prepared.oi2018 as any);
      addSource('search-oi2025', prepared.oi2025 as any);
      addSource('arc7', data.arc7 as any);
      addSource('band', data.band as any);
      addSource('arc-markers', prepared.arcMarkers as any);
      addSource('cloud', data.cloud as any);
      addSource('sea-state', data.seaState as any);
      addSource('currents', prepared.currents as any);
      addSource('arcs', prepared.arcs as any);
      addSource('inmarsat', data.inmarsat as any);
      addSource('drift', prepared.drift as any);
      addSource('airspace', data.airspace as any);
      addSource('radars', prepared.radars as any);
      addSource('pings', data.pings as any);
      addSource('estimates', prepared.estimates as any);
      addSource('planned', {
        type: 'FeatureCollection',
        features: [
          ...prepared.planned,
          ...prepared.waypointFeatures,
        ],
      } as any);
      addSource('track', prepared.track as any);
      addSource('track-progress', emptyFC() as any);
      addSource('last-fix', prepared.lastFix as any);
      addSource('aircraft', emptyFC() as any);
      addSource('debris-uncertainty', data.debrisUncertainty as any);
      addSource('debris', prepared.debrisGroups as any);
      addSource('active-debris', emptyFC() as any);
      addSource('excluded-debris', data.debrisExcluded as any);
      addSource('crash-sites', data.crashSites as any);
      addSource('crash-context', data.crashContext as any);
      addSource('crash-selected', emptyFC() as any);
      addSource('crash-labels', prepared.crashPolygonLabels as any);

      // -------- Search layers -------------------------------------------------
      m.addLayer({
        id: 'atsb-fill', type: 'fill', source: 'search-atsb',
        paint: { 'fill-color': '#2cbdf0', 'fill-opacity': 0.22 },
      });
      m.addLayer({
        id: 'atsb-outline', type: 'line', source: 'search-atsb',
        paint: { 'line-color': '#54d6ff', 'line-width': 1.2, 'line-opacity': 0.86 },
      });
      m.addLayer({
        id: 'oi2018-fill', type: 'fill', source: 'search-oi2018',
        paint: { 'fill-color': '#ffb454', 'fill-opacity': 0.24 },
      });
      m.addLayer({
        id: 'oi2018-outline', type: 'line', source: 'search-oi2018',
        paint: { 'line-color': '#ffc470', 'line-width': 1.0, 'line-opacity': 0.84 },
      });
      m.addLayer({
        id: 'oi2025-fill', type: 'fill', source: 'search-oi2025',
        paint: { 'fill-color': '#ff6b96', 'fill-opacity': 0.09 },
      });
      m.addLayer({
        id: 'oi2025-outline', type: 'line', source: 'search-oi2025',
        paint: { 'line-color': '#ff86a8', 'line-width': 2, 'line-dasharray': [3, 2], 'line-opacity': 0.95 },
      });
      m.addLayer({
        id: 'estimates-poly-fill', type: 'fill', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'id'], 'atsb-fpr-2016-new-area']],
        paint: { 'fill-color': '#84e39b', 'fill-opacity': 0.10 },
      });
      m.addLayer({
        id: 'estimates-poly-outline', type: 'line', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'id'], 'atsb-fpr-2016-new-area']],
        paint: { 'line-color': '#84e39b', 'line-width': 1.3, 'line-dasharray': [2, 1.5], 'line-opacity': 0.9 },
      });
      m.addLayer({
        id: 'estimates-lines', type: 'line', source: 'estimates',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: {
          'line-color': ['match', ['get', 'tier'], 'official', '#84e39b', '#b39bff'],
          'line-width': 2.4, 'line-opacity': 0.78, 'line-dasharray': [1.2, 1.6],
        },
      });
      m.addLayer({
        id: 'band-fill', type: 'fill', source: 'band',
        paint: { 'fill-color': '#ffb454', 'fill-opacity': 0.075 },
      });
      m.addLayer({
        id: 'band-outline', type: 'line', source: 'band',
        paint: { 'line-color': '#ffcf8a', 'line-width': 1.1, 'line-opacity': 0.5, 'line-dasharray': [4, 4] },
      });
      m.addLayer({
        id: 'cloud-fill', type: 'fill', source: 'cloud',
        paint: {
          'fill-color': ['interpolate', ['linear'], ['get', 'cloud'], 0, '#8fa6ba', 1, '#e4edf4'],
          'fill-opacity': ['interpolate', ['linear'], ['get', 'cloud'], 0, 0.0, 0.25, 0.05, 0.7, 0.22, 1, 0.34],
        },
      });
      m.addLayer({
        id: 'sea-state-glow', type: 'line', source: 'sea-state',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['interpolate', ['linear'], ['get', 'hs_m'], 2.4, '#2c7fb8', 2.8, '#2dd4bf', 3.2, '#facc15', 3.6, '#fb923c', 4.0, '#ef4444'],
          'line-width': 12, 'line-blur': 6, 'line-opacity': 0.22,
        },
      });
      m.addLayer({
        id: 'sea-state-line', type: 'line', source: 'sea-state',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['interpolate', ['linear'], ['get', 'hs_m'], 2.4, '#2c7fb8', 2.8, '#2dd4bf', 3.2, '#facc15', 3.6, '#fb923c', 4.0, '#ef4444'],
          'line-width': 4.2, 'line-opacity': 0.95,
        },
      });

      // -------- Ocean currents ------------------------------------------------
      const arrowLayout: any = {
        'icon-image': 'icon-arrow',
        'icon-rotate': ['get', 'dir'],
        'icon-rotation-alignment': 'map',
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 1.5, 0.16, 3.5, 0.24, 6, 0.42, 9, 0.62],
      };
      const arrowPaint: any = {
        'icon-color': ['interpolate', ['linear'], ['get', 'speed'], 0.03, '#2d607a', 0.35, '#3e98b8', 0.7, '#64d8ef', 1.1, '#c8f7ff'],
        'icon-opacity': ['interpolate', ['linear'], ['get', 'speed'], 0.03, 0.5, 0.5, 0.82, 1.1, 0.95],
        'icon-halo-color': 'rgba(5,11,19,0.65)',
        'icon-halo-width': 0.7,
      };
      m.addLayer({
        id: 'currents-arrows-coarse', type: 'symbol', source: 'currents',
        filter: ['==', ['get', 'coarse'], true],
        maxzoom: 4.4,
        layout: arrowLayout, paint: arrowPaint,
      });
      m.addLayer({
        id: 'currents-arrows', type: 'symbol', source: 'currents',
        minzoom: 4.4,
        layout: arrowLayout, paint: arrowPaint,
      });

      // -------- Airspace & satellite arcs ------------------------------------
      m.addLayer({
        id: 'airspace-line', type: 'line', source: 'airspace',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: {
          'line-color': ['match', ['get', 'kind'], 'adiz', '#b39bff', '#7f9ab0'],
          'line-width': 1.0, 'line-opacity': 0.55, 'line-dasharray': [3, 3],
        },
      });
      m.addLayer({
        id: 'arcs-line', type: 'line', source: 'arcs',
        paint: { 'line-color': '#5cd7ff', 'line-width': 1.2, 'line-opacity': 0.34, 'line-dasharray': [1.5, 2.5] },
      });
      m.addLayer({
        id: 'arcs-active-glow', type: 'line', source: 'arcs',
        paint: { 'line-color': '#5cd7ff', 'line-width': 10, 'line-blur': 5, 'line-opacity': 0.32 },
      });
      m.addLayer({
        id: 'arcs-active', type: 'line', source: 'arcs',
        paint: { 'line-color': '#9be7ff', 'line-width': 2.8, 'line-opacity': 1 },
      });
      m.addLayer({
        id: 'inmarsat-track-line', type: 'line', source: 'inmarsat',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': '#5cd7ff', 'line-width': 1.4, 'line-dasharray': [2.5, 2.5], 'line-opacity': 0.6 },
      });

      // -------- 7th arc -------------------------------------------------------
      m.addLayer({
        id: 'arc7-line', type: 'line', source: 'arc7',
        filter: ['==', ['get', 'layer'], 'arc7-atsb-reference'],
        paint: { 'line-color': '#ffb454', 'line-width': 2.5, 'line-opacity': 0.98 },
      });
      m.addLayer({
        id: 'arc7-sealevel', type: 'line', source: 'arc7',
        filter: ['==', ['get', 'layer'], 'arc7-sea-level'],
        paint: { 'line-color': '#ffd8a0', 'line-width': 1.1, 'line-dasharray': [2, 2.2], 'line-opacity': 0.65 },
      });
      m.addLayer({
        id: 'arc7-ugib', type: 'line', source: 'arc7',
        filter: ['==', ['get', 'layer'], 'arc7-ugib-2020'],
        paint: { 'line-color': '#b39bff', 'line-width': 1.1, 'line-dasharray': [1, 2], 'line-opacity': 0.7 },
      });
      m.addLayer({
        id: 'arc7-active-glow', type: 'line', source: 'arc7',
        filter: ['all', ['==', ['get', 'layer'], 'arc7-atsb-reference']],
        layout: { visibility: 'none' },
        paint: { 'line-color': '#ffb454', 'line-width': 12, 'line-blur': 6, 'line-opacity': 0.4 },
      });
      m.addLayer({
        id: 'arc-markers-label', type: 'symbol', source: 'arc-markers',
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 10,
          'text-offset': [0.9, 0],
          'text-anchor': 'left',
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: { 'text-color': '#ffd28f', 'text-halo-color': '#050b13', 'text-halo-width': 1.6 },
      });

      // -------- Drift paths ---------------------------------------------------
      m.addLayer({
        id: 'drift-line', type: 'line', source: 'drift',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#b39bff', 'line-width': 1.1, 'line-opacity': 0.3 },
      });
      m.addLayer({
        id: 'drift-active', type: 'line', source: 'drift',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#e1d3ff', 'line-width': 2.2, 'line-opacity': 0.95 },
      });

      // -------- Radars, pings, estimates --------------------------------------
      m.addLayer({
        id: 'radar-ranges-line', type: 'line', source: 'radars',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': '#ffb454', 'line-width': 0.8, 'line-opacity': 0.38, 'line-dasharray': [2, 2] },
      });
      m.addLayer({
        id: 'radar-sites-glow', type: 'circle', source: 'radars',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 11, 'circle-blur': 0.8,
          'circle-color': ['match', ['get', 'saw'], 'yes', '#ffb454', 'unclear', '#b39bff', '#6f8292'],
          'circle-opacity': 0.25,
        },
      });
      m.addLayer({
        id: 'radar-sites-circle', type: 'circle', source: 'radars',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 4.2,
          'circle-color': ['match', ['get', 'saw'], 'yes', '#ffb454', 'unclear', '#b39bff', '#6f8292'],
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1.4,
        },
      });
      m.addLayer({
        id: 'radar-sites-label', type: 'symbol', source: 'radars',
        filter: ['==', ['geometry-type'], 'Point'],
        minzoom: 5.2,
        layout: {
          'text-field': ['get', 'short'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 9.5,
          'text-offset': [0, 1.3],
          'text-anchor': 'top',
          'text-optional': true,
          'text-max-width': 11,
        },
        paint: { 'text-color': '#e8d3b3', 'text-halo-color': '#050b13', 'text-halo-width': 1.5 },
      });
      m.addLayer({
        id: 'pings-line', type: 'line', source: 'pings',
        filter: ['==', ['get', 'kind'], 'ping-track'],
        paint: { 'line-color': '#ff8a3d', 'line-width': 2, 'line-opacity': 0.85, 'line-dasharray': [2, 1.5] },
      });
      m.addLayer({
        id: 'pings-glow', type: 'circle', source: 'pings',
        filter: ['==', ['get', 'kind'], 'ping'],
        paint: { 'circle-radius': 15, 'circle-blur': 0.9, 'circle-color': '#ff8a3d', 'circle-opacity': 0.25 },
      });
      m.addLayer({
        id: 'pings-circle', type: 'circle', source: 'pings',
        filter: ['==', ['get', 'kind'], 'ping'],
        paint: {
          'circle-radius': 5,
          'circle-color': ['match', ['get', 'who'], 'haixun', '#ffd166', '#ff8a3d'],
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1.4,
        },
      });
      m.addLayer({
        id: 'estimates-official-point', type: 'circle', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'tier'], 'official']],
        paint: {
          'circle-radius': ['case', ['==', ['get', 'id'], 'csiro-2017-part3-best'], 7, 4.5],
          'circle-color': '#84e39b',
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1.5,
          'circle-opacity': 0.95,
        },
      });
      m.addLayer({
        id: 'estimates-independent-point', type: 'circle', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'tier'], 'independent']],
        paint: {
          'circle-radius': 4.8,
          'circle-color': '#b39bff',
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1.4,
          'circle-opacity': 0.92,
        },
      });
      m.addLayer({
        id: 'estimates-labels', type: 'symbol', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'id'], 'csiro-2017-part3-best']],
        layout: {
          'text-field': 'CSIRO 2017 · 35.6°S 92.8°E',
          'text-font': ['Noto Sans Bold'],
          'text-size': 10.5,
          'text-offset': [0, -1.7],
          'text-anchor': 'bottom',
          'text-optional': true,
        },
        paint: { 'text-color': '#a8efb9', 'text-halo-color': '#050b13', 'text-halo-width': 1.8 },
      });
      m.addLayer({
        id: 'estimates-labels-independent', type: 'symbol', source: 'estimates',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'tier'], 'independent']],
        minzoom: 4.6,
        layout: {
          'text-field': ['get', 'short'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 9.5,
          'text-offset': [0, -1.4],
          'text-anchor': 'bottom',
          'text-optional': true,
          'text-max-width': 12,
        },
        paint: { 'text-color': '#d0c3ff', 'text-halo-color': '#050b13', 'text-halo-width': 1.5 },
      });

      // -------- Track, planned route, waypoints -------------------------------
      m.addLayer({
        id: 'planned-line', type: 'line', source: 'planned',
        filter: ['==', ['geometry-type'], 'LineString'],
        paint: { 'line-color': '#dbe8f0', 'line-width': 1.3, 'line-opacity': 0.4, 'line-dasharray': [2, 3] },
      });
      m.addLayer({
        id: 'waypoints-circle', type: 'circle', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'filed']],
        paint: { 'circle-radius': 2.3, 'circle-color': '#e4edf4', 'circle-opacity': 0.82, 'circle-stroke-color': '#06111a', 'circle-stroke-width': 0.8 },
      });
      m.addLayer({
        id: 'waypoints-label', type: 'symbol', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'filed']],
        minzoom: 4.4,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 9.5,
          'text-offset': [0, -1.0],
          'text-anchor': 'bottom',
          'text-optional': true,
        },
        paint: { 'text-color': '#b9c9d5', 'text-halo-color': '#050b13', 'text-halo-width': 1.5 },
      });
      m.addLayer({
        id: 'n571-circle', type: 'circle', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'n571']],
        paint: { 'circle-radius': 2.5, 'circle-color': '#ffcf8a', 'circle-opacity': 0.9, 'circle-stroke-color': '#06111a', 'circle-stroke-width': 0.8 },
      });
      m.addLayer({
        id: 'n571-label', type: 'symbol', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'n571']],
        minzoom: 5.2,
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 10,
          'text-offset': [0, -1.1],
          'text-anchor': 'bottom',
          'text-optional': true,
        },
        paint: { 'text-color': '#ffd698', 'text-halo-color': '#050b13', 'text-halo-width': 1.6 },
      });
      m.addLayer({
        id: 'airports-label', type: 'symbol', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'airport']],
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-offset': [0, -1.3],
          'text-anchor': 'bottom',
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#f5f1e6', 'text-halo-color': '#050b13', 'text-halo-width': 2 },
      });
      m.addLayer({
        id: 'airports-circle', type: 'circle', source: 'planned',
        filter: ['all', ['==', ['geometry-type'], 'Point'], ['==', ['get', 'kind'], 'airport']],
        paint: { 'circle-radius': 4.5, 'circle-color': '#f5f1e6', 'circle-stroke-color': '#050b13', 'circle-stroke-width': 1.6 },
      });

      m.addLayer({
        id: 'inmarsat-circle', type: 'circle', source: 'inmarsat',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: { 'circle-radius': 15, 'circle-color': '#5cd7ff', 'circle-opacity': 0.14, 'circle-stroke-color': '#5cd7ff', 'circle-stroke-width': 1, 'circle-stroke-opacity': 0.5 },
      });
      m.addLayer({
        id: 'inmarsat-icon', type: 'symbol', source: 'inmarsat',
        filter: ['==', ['geometry-type'], 'Point'],
        layout: { 'icon-image': 'icon-satellite', 'icon-size': 0.42, 'icon-allow-overlap': true },
        paint: { 'icon-color': '#c9f4ff' },
      });
      m.addLayer({
        id: 'inmarsat-label', type: 'symbol', source: 'inmarsat',
        filter: ['==', ['geometry-type'], 'Point'],
        layout: {
          'text-field': 'INMARSAT-3 F1 · 64.46°E',
          'text-font': ['Noto Sans Bold'],
          'text-size': 10,
          'text-offset': [0, 1.8],
          'text-anchor': 'top',
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#9ee8ff', 'text-halo-color': '#050b13', 'text-halo-width': 1.6 },
      });

      // -------- Recorded track and aircraft -----------------------------------
      m.addLayer({
        id: 'track-base-line', type: 'line', source: 'track',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffb454', 'line-width': 2.0, 'line-opacity': 0.35 },
      });
      m.addLayer({
        id: 'track-progress-glow', type: 'line', source: 'track-progress',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffb454', 'line-width': 12, 'line-blur': 6, 'line-opacity': 0.28 },
      });
      m.addLayer({
        id: 'track-progress-line', type: 'line', source: 'track-progress',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffd28f', 'line-width': 3.2, 'line-opacity': 1 },
      });
      m.addLayer({
        id: 'last-fix-glow', type: 'circle', source: 'last-fix',
        paint: { 'circle-radius': 16, 'circle-blur': 1, 'circle-color': '#ff5d6c', 'circle-opacity': 0.28 },
      });
      m.addLayer({
        id: 'last-fix-circle', type: 'circle', source: 'last-fix',
        paint: { 'circle-radius': 4.5, 'circle-color': '#ff5d6c', 'circle-stroke-color': '#fff4ef', 'circle-stroke-width': 1.4 },
      });
      m.addLayer({
        id: 'last-fix-label', type: 'symbol', source: 'last-fix',
        layout: {
          'text-field': 'LAST RADAR FIX · 18:22:12 UTC',
          'text-font': ['Noto Sans Bold'],
          'text-size': 10,
          'text-offset': [0, -1.8],
          'text-anchor': 'bottom',
          'text-allow-overlap': true,
        },
        paint: { 'text-color': '#ffd0d5', 'text-halo-color': '#050b13', 'text-halo-width': 1.8 },
      });
      m.addLayer({
        id: 'aircraft-halo', type: 'circle', source: 'aircraft',
        paint: {
          'circle-radius': 15, 'circle-color': '#ffb454', 'circle-opacity': 0.16,
          'circle-stroke-color': '#ffb454', 'circle-stroke-width': 1.2, 'circle-stroke-opacity': 0.65,
        },
      });
      m.addLayer({
        id: 'aircraft-plane', type: 'symbol', source: 'aircraft',
        layout: {
          'icon-image': 'icon-plane',
          'icon-size': ['interpolate', ['linear'], ['zoom'], 3, 0.55, 6, 0.85, 9, 1.15],
          'icon-rotate': ['get', 'heading'],
          'icon-rotation-alignment': 'map',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
        paint: {
          'icon-color': ['case', ['==', ['get', 'phase'], 'turnback'], '#ffcf8a', '#ffe0b0'],
          'icon-halo-color': '#050b13',
          'icon-halo-width': 1.6,
        },
      });

      // -------- Debris --------------------------------------------------------
      m.addLayer({
        id: 'debris-uncertainty-fill', type: 'fill', source: 'debris-uncertainty',
        paint: { 'fill-color': '#ffb454', 'fill-opacity': 0.06 },
      });
      m.addLayer({
        id: 'debris-uncertainty-outline', type: 'line', source: 'debris-uncertainty',
        paint: { 'line-color': '#ffb454', 'line-width': 1, 'line-opacity': 0.55, 'line-dasharray': [2, 2] },
      });
      m.addLayer({
        id: 'excluded-circle', type: 'circle', source: 'excluded-debris',
        paint: {
          'circle-radius': 3.2,
          'circle-color': ['match', ['get', 'cat'], 'ruled out', '#7d8b96', '#a89272'],
          'circle-opacity': 0.8,
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1,
        },
      });
      m.addLayer({
        id: 'debris-active-halo', type: 'circle', source: 'active-debris',
        paint: {
          'circle-radius': 17, 'circle-color': 'rgba(255,255,255,0)',
          'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2, 'circle-stroke-opacity': 0.95,
        },
      });
      m.addLayer({
        id: 'debris-active-pulse', type: 'circle', source: 'active-debris',
        paint: {
          'circle-radius': 24, 'circle-color': 'rgba(255,255,255,0)',
          'circle-stroke-color': '#ffffff', 'circle-stroke-width': 1, 'circle-stroke-opacity': 0.35,
        },
      });
      m.addLayer({
        id: 'debris-circle', type: 'circle', source: 'debris',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 2, 5.2, 4.5, 6.5, 8, 8.5],
          'circle-color': [
            'match', ['get', 'tier'],
            'confirmed', TIER_COLORS.confirmed,
            'almost certain', TIER_COLORS['almost certain'],
            'highly likely', TIER_COLORS['highly likely'],
            TIER_COLORS.likely,
          ],
          'circle-stroke-color': '#061018', 'circle-stroke-width': 1.5,
          'circle-opacity': 0.98,
        },
      });
      m.addLayer({
        id: 'debris-label', type: 'symbol', source: 'debris',
        layout: {
          'text-field': ['get', 'label'],
          'text-font': ['Noto Sans Bold'],
          'text-size': ['interpolate', ['linear'], ['zoom'], 2, 8, 6, 10],
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: { 'text-color': '#061018' },
      });

      // -------- Crash-site candidates ----------------------------------------
      const crashColor = ['match', ['get', 'confidence'], 'B', '#ffd166', 'C', '#b39bff', '#9fb0bd'] as any;
      m.addLayer({
        id: 'crash-priority-fill', type: 'fill', source: 'crash-context',
        filter: ['==', ['get', 'kind'], 'priority-window'],
        paint: { 'fill-color': '#84e39b', 'fill-opacity': 0.035 },
      });
      m.addLayer({
        id: 'crash-priority-outline', type: 'line', source: 'crash-context',
        filter: ['==', ['get', 'kind'], 'priority-window'],
        paint: { 'line-color': '#9be7b1', 'line-width': 1.6, 'line-opacity': 0.8, 'line-dasharray': [6, 4] },
      });
      m.addLayer({
        id: 'crash-sites-fill', type: 'fill', source: 'crash-sites',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: {
          'fill-color': crashColor,
          'fill-opacity': ['match', ['get', 'confidence'], 'B', 0.34, 'C', 0.22, 0.2],
        },
      });
      m.addLayer({
        id: 'crash-sites-outline', type: 'line', source: 'crash-sites',
        filter: ['==', ['geometry-type'], 'Polygon'],
        paint: { 'line-color': crashColor, 'line-width': 2.2, 'line-opacity': 0.95 },
      });
      m.addLayer({
        id: 'crash-sites-circle', type: 'circle', source: 'crash-sites',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 4, 4.5, 7, 6.5, 10, 8.5],
          'circle-color': crashColor,
          'circle-stroke-color': '#06111a', 'circle-stroke-width': 1.8,
          'circle-opacity': 0.98,
        },
      });
      m.addLayer({
        id: 'crash-selected-line', type: 'line', source: 'crash-selected',
        filter: ['==', ['geometry-type'], 'Polygon'],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 2.8, 'line-opacity': 0.96 },
      });
      m.addLayer({
        id: 'crash-selected-point', type: 'circle', source: 'crash-selected',
        filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 13, 'circle-color': 'rgba(255,255,255,0)',
          'circle-stroke-color': '#ffffff', 'circle-stroke-width': 2.2,
        },
      });
      m.addLayer({
        id: 'crash-sites-poly-labels', type: 'symbol', source: 'crash-labels',
        layout: {
          'text-field': ['get', 'num'], 'text-font': ['Noto Sans Bold'], 'text-size': 10.5,
          'text-offset': ['match', ['get', 'id'], 'gap-central', ['literal', [-1.4, 0.25]], 'gap-east', ['literal', [1.4, -0.25]], 'gap-west', ['literal', [-1.0, 0.3]], ['literal', [0, 0]]] as any,
          'text-allow-overlap': true, 'text-ignore-placement': true,
        },
        paint: { 'text-color': '#fff9ef', 'text-halo-color': '#050b13', 'text-halo-width': 1.8 },
      });
      m.addLayer({
        id: 'crash-sites-point-labels', type: 'symbol', source: 'crash-sites',
        filter: ['==', ['geometry-type'], 'Point'],
        minzoom: 5.2,
        layout: {
          'text-field': ['get', 'short'], 'text-font': ['Noto Sans Bold'], 'text-size': 9.5,
          'text-offset': [1.0, 0], 'text-anchor': 'left', 'text-optional': true,
          'text-max-width': 11,
        },
        paint: { 'text-color': '#e9dfc9', 'text-halo-color': '#050b13', 'text-halo-width': 1.7 },
      });

      m.on('click', (e: any) => {
        const layersToQuery = [
          'crash-sites-circle',
          'crash-sites-fill',
          'crash-sites-outline',
          'debris-circle',
          'excluded-circle',
          'pings-circle',
          'pings-line',
          'radar-sites-circle',
          'sea-state-line',
          'oi2025-outline',
          'oi2018-fill',
          'atsb-fill',
        ].filter((id) => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none');
        const feats = m.queryRenderedFeatures(e.point, { layers: layersToQuery });
        if (!feats.length) return;
        // pick topmost feature according to query order (queryRenderedFeatures returns topmost first; our layers are listed in priority order)
        const f = feats[0];
        const lid = f.layer.id;
        const p = (f.properties ?? {}) as Record<string, any>;
        let sel: MapSelection | null = null;
        if (lid === 'crash-sites-circle' || lid === 'crash-sites-fill' || lid === 'crash-sites-outline') {
          sel = { type: 'crash-site', layerId: lid, properties: { id: String(p.id) }, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'debris-circle') {
          let ids: string[] = [];
          if (Array.isArray(p.ids)) ids = p.ids.map(String);
          else if (typeof p.ids === 'string') {
            try { ids = JSON.parse(p.ids); } catch { ids = []; }
          }
          sel = { type: 'debris', layerId: lid, properties: { ...p, ids }, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'excluded-circle') {
          sel = { type: 'excluded', layerId: lid, properties: p, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'radar-sites-circle') {
          sel = { type: 'radar', layerId: lid, properties: p, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'pings-circle' || lid === 'pings-line') {
          sel = { type: 'ping', layerId: lid, properties: p, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'sea-state-line') {
          sel = { type: 'sea-state', layerId: lid, properties: p, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        } else if (lid === 'oi2025-outline' || lid === 'oi2018-fill' || lid === 'atsb-fill') {
          sel = { type: 'search', layerId: lid, properties: p, lngLat: [e.lngLat.lng, e.lngLat.lat] };
        }
        if (sel) callbacksRef.current.onMapSelect(sel);
      });

      let hovered = false;
      m.on('mousemove', (e: any) => {
        const layersToQuery = ['crash-sites-circle', 'crash-sites-fill', 'crash-sites-outline', 'debris-circle', 'excluded-circle', 'pings-circle', 'pings-line', 'radar-sites-circle', 'sea-state-line', 'oi2025-outline', 'oi2018-fill', 'atsb-fill'].filter((id) => m.getLayer(id) && m.getLayoutProperty(id, 'visibility') !== 'none');
        const feats = layersToQuery.length ? m.queryRenderedFeatures(e.point, { layers: layersToQuery }) : [];
        const next = feats.length > 0;
        if (next !== hovered) {
          hovered = next;
          m.getCanvas().style.cursor = hovered ? 'pointer' : '';
        }
      });

      setLoaded(true);
    });
      })
      .catch((err) => {
        console.error('Failed to initialise map', err);
      });

    return () => {
      cancelled = true;
      if (map) map.remove();
      mapRef.current = null;
      setLoaded(false);
    };
  }, [data, prepared]);

  // -------------------------------------------------------------------------
  // Basemap
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const s = BASEMAP_SETTINGS[basemap] ?? BASEMAP_SETTINGS.relief;
    if (map.getLayer('base-gebco')) map.setPaintProperty('base-gebco', 'raster-opacity', s.gebco);
    if (map.getLayer('base-bluemarble')) map.setPaintProperty('base-bluemarble', 'raster-opacity', s.bluemarble);
    if (map.getLayer('background')) map.setPaintProperty('background', 'background-color', s.background);
    if (map.getLayer('water')) {
      map.setPaintProperty('water', 'fill-color', s.waterColor);
      map.setPaintProperty('water', 'fill-opacity', s.waterOpacity);
    }
  }, [basemap, loaded]);

  // -------------------------------------------------------------------------
  // Layer visibility
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const mapLayers: Record<string, string[]> = {
      'planned-route': ['planned-line'],
      track: ['track-base-line', 'track-progress-glow', 'track-progress-line', 'aircraft-halo', 'aircraft-plane', 'last-fix-glow', 'last-fix-circle', 'last-fix-label'],
      waypoints: ['waypoints-circle', 'waypoints-label', 'n571-circle', 'n571-label', 'airports-label', 'airports-circle'],
      'radar-sites': ['radar-ranges-line', 'radar-sites-glow', 'radar-sites-circle', 'radar-sites-label'],
      airspace: ['airspace-line'],
      'handshake-arcs': ['arcs-line', 'arcs-active-glow', 'arcs-active'],
      arc7: ['arc7-line', 'arc7-sealevel', 'arc7-ugib', 'arc7-active-glow', 'arc-markers-label'],
      band: ['band-fill', 'band-outline'],
      inmarsat: ['inmarsat-track-line', 'inmarsat-circle', 'inmarsat-icon', 'inmarsat-label'],
      'sea-state': ['sea-state-glow', 'sea-state-line'],
      cloud: ['cloud-fill'],
      'search-atsb': ['atsb-fill', 'atsb-outline'],
      'search-oi2018': ['oi2018-fill', 'oi2018-outline'],
      'search-oi2025': ['oi2025-fill', 'oi2025-outline'],
      estimates: ['estimates-poly-fill', 'estimates-poly-outline', 'estimates-lines', 'estimates-official-point', 'estimates-independent-point', 'estimates-labels', 'estimates-labels-independent'],
      pings: ['pings-line', 'pings-glow', 'pings-circle'],
      debris: ['debris-circle', 'debris-label', 'debris-uncertainty-fill', 'debris-uncertainty-outline', 'debris-active-halo', 'debris-active-pulse'],
      'excluded-debris': ['excluded-circle'],
      drift: ['drift-line', 'drift-active'],
      currents: ['currents-arrows-coarse', 'currents-arrows'],
      'crash-sites': ['crash-sites-fill', 'crash-sites-outline', 'crash-sites-circle', 'crash-sites-poly-labels', 'crash-sites-point-labels', 'crash-selected-line', 'crash-selected-point'],
      'crash-priority': ['crash-priority-fill', 'crash-priority-outline'],
    };
    for (const [key, ids] of Object.entries(mapLayers)) {
      const vis = layers[key] ? 'visible' : 'none';
      if (key === 'arc7') {
        // arc7-active-glow is controlled separately by activeArc; keep arc-markers independent of base arc visibility
        for (const id of ['arc7-line', 'arc7-sealevel', 'arc7-ugib', 'arc-markers-label']) {
          if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
        }
        continue;
      }
      for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', vis);
    }
    if (map.getLayer('arc7-active-glow')) {
      const arc = activeArcAt(stateRef.current.time, data.flight);
      map.setLayoutProperty('arc7-active-glow', 'visibility', arc === 7 && layers.arc7 ? 'visible' : 'none');
    }
  }, [layers, loaded, data]);

  // -------------------------------------------------------------------------
  // Time updates: progress trail, aircraft, active arc
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const progressSrc = map.getSource('track-progress') as GeoJSONSource | undefined;
    const aircraftSrc = map.getSource('aircraft') as GeoJSONSource | undefined;
    if (progressSrc) {
      const pts = progressPathAt(time, data.flight);
      progressSrc.setData(
        pts && pts.length > 1
          ? { type: 'Feature', geometry: { type: 'LineString', coordinates: pts }, properties: {} }
          : { type: 'FeatureCollection', features: [] },
      );
    }
    if (aircraftSrc) {
      if (time < LAST_RADAR) {
        const pos = positionAt(time, data.flight);
        const phase = time < 0 ? 'pre' : getAircraftState(time, data.flight).phase;
        aircraftSrc.setData({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [pos.lon, pos.lat] },
          properties: { heading: pos.heading, phase },
        });
      } else {
        aircraftSrc.setData({ type: 'FeatureCollection', features: [] });
      }
    }
    const arc = activeArcAt(time, data.flight);
    if (map.getLayer('arcs-active')) {
      map.setFilter('arcs-active', ['==', ['get', 'arc'], arc ?? -1] as any);
      map.setFilter('arcs-active-glow', ['==', ['get', 'arc'], arc ?? -1] as any);
    }
    if (map.getLayer('arc7-active-glow')) {
      map.setLayoutProperty('arc7-active-glow', 'visibility', arc === 7 && stateRef.current.layers.arc7 ? 'visible' : 'none');
    }
  }, [time, loaded, data]);

  // -------------------------------------------------------------------------
  // Selected debris highlight + drift linkage
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const activeSrc = map.getSource('active-debris') as GeoJSONSource | undefined;
    const item = data.debrisItems.find((d) => d.id === selectedDebrisId);
    if (activeSrc) {
      activeSrc.setData(
        item && item.lon != null && item.lat != null
          ? { type: 'Feature', geometry: { type: 'Point', coordinates: [item.lon, item.lat] }, properties: {} }
          : { type: 'FeatureCollection', features: [] },
      );
    }
    if (map.getLayer('drift-active')) {
      map.setFilter('drift-active', ['==', ['get', 'debrisId'], selectedDebrisId ?? '__none__'] as any);
    }
  }, [selectedDebrisId, loaded, data]);

  // -------------------------------------------------------------------------
  // Selected crash candidate highlight
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded) return;
    const src = map.getSource('crash-selected') as GeoJSONSource | undefined;
    if (!src) return;
    const f = data.crashSites.features.find((x) => x.properties.id === selectedCrashSiteId);
    src.setData((f ?? { type: 'FeatureCollection', features: [] }) as any);
  }, [selectedCrashSiteId, loaded, data]);

  // -------------------------------------------------------------------------
  // Camera requests
  // -------------------------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !loaded || !viewRequest) return;
    const padding = getPadding();
    if (viewRequest.type === 'bounds' && viewRequest.bounds) {
      map.fitBounds(viewRequest.bounds, {
        padding,
        duration: 1500,
        maxZoom: viewRequest.maxZoom ?? 7.6,
        essential: true,
      });
    } else if (viewRequest.type === 'center' && viewRequest.center) {
      map.easeTo({
        center: viewRequest.center,
        zoom: viewRequest.zoom ?? 5.2,
        padding,
        duration: 1400,
        essential: true,
      });
    }
  }, [viewRequest, loaded]);

  // expose current chapter for CSS tinting if needed
  return <div ref={containerRef} className="map-container" data-chapter={chapter} aria-label="Interactive map of MH370 evidence" />;
}
