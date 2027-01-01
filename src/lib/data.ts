import type {
  DebrisItem,
  FlightEventsFile,
  GeoCollection,
} from '../types';
import { buildFlightModel, type FlightModel } from './state';

export interface WeatherPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  hourly: {
    time: string[];
    temperature_2m: (number | null)[];
    relative_humidity_2m: (number | null)[];
    precipitation: (number | null)[];
    cloud_cover: (number | null)[];
    wind_speed_10m: (number | null)[];
    wind_direction_10m: (number | null)[];
    pressure_msl: (number | null)[];
    weather_code: (number | null)[];
  };
  source: string;
}

export interface AtlasData {
  flight: FlightModel;
  arcs: GeoCollection;
  arc7: GeoCollection;
  band: GeoCollection;
  inmarsat: GeoCollection;
  atsb: GeoCollection;
  oi2018: GeoCollection;
  oi2018Sites: GeoCollection;
  oi2025: GeoCollection;
  estimatesOfficial: GeoCollection;
  estimatesIndependent: GeoCollection;
  debris: GeoCollection;
  debrisExcluded: GeoCollection;
  debrisUncertainty: GeoCollection;
  drift: GeoCollection;
  currents: GeoCollection;
  seaState: GeoCollection;
  cloud: GeoCollection;
  radars: GeoCollection;
  pings: GeoCollection;
  airspace: GeoCollection;
  weather: Record<string, WeatherPoint>;
  airplane: any;
  debrisCatalogue: any;
  debrisImages: Record<string, any>;
  visibilitySummary: any;
  driftBuoys: any;
  crashSites: GeoCollection;
  crashContext: GeoCollection;
  crashData: any;
  debrisItems: DebrisItem[];
  excludedItems: any[];
}

const ASSET_BASE = import.meta.env.BASE_URL || './';

function assetUrl(path: string): string {
  return `${ASSET_BASE}${path.replace(/^\/+/, '')}`;
}

async function getJson<T = any>(path: string): Promise<T> {
  const res = await fetch(assetUrl(path));
  if (!res.ok) throw new Error(`Failed to load ${path}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function loadAtlasData(): Promise<AtlasData> {
  const [
    flightFile, radar, arcs, arc7, band, inmarsat, atsb, oi2018, oi2018Sites, oi2025,
    estimatesOfficial, estimatesIndependent, debris, debrisExcluded, debrisUncertainty,
    drift, currents, seaState, cloud, radars, pings, airspace, weather, airplane,
    debrisCatalogue, debrisImages, visibilitySummary, driftBuoys,
    crashSites, crashContext, crashData,
  ] = await Promise.all([
    getJson<FlightEventsFile>('data/flight-events.json'),
    getJson<GeoCollection>('data/radar-traced.geojson'),
    getJson<GeoCollection>('data/handshake-arcs.geojson'),
    getJson<GeoCollection>('data/arc7.geojson'),
    getJson<GeoCollection>('data/arc7-band.geojson'),
    getJson<GeoCollection>('data/inmarsat-3f1.geojson'),
    getJson<GeoCollection>('data/atsb-coverage.geojson'),
    getJson<GeoCollection>('data/oi-2018-coverage.geojson'),
    getJson<GeoCollection>('data/oi-2018-sites.geojson'),
    getJson<GeoCollection>('data/oi-2025-zone.geojson'),
    getJson<GeoCollection>('data/estimates-official.geojson'),
    getJson<GeoCollection>('data/estimates-independent.geojson'),
    getJson<GeoCollection>('data/debris.geojson'),
    getJson<GeoCollection>('data/debris-excluded.geojson'),
    getJson<GeoCollection>('data/debris-uncertainty.geojson'),
    getJson<GeoCollection>('data/drift-paths.geojson'),
    getJson<GeoCollection>('data/ocean-currents.geojson'),
    getJson<GeoCollection>('data/sea-state-2014.geojson'),
    getJson<GeoCollection>('data/visibility-2014.geojson'),
    getJson<GeoCollection>('data/radars-2014.geojson'),
    getJson<GeoCollection>('data/pings-2014.geojson'),
    getJson<GeoCollection>('data/airspace.geojson'),
    getJson<Record<string, WeatherPoint>>('data/weather-flight.json'),
    getJson<any>('data/airplane.json'),
    getJson<any>('data/debris-catalogue.json'),
    getJson<Record<string, any>>('data/debris-images.json'),
    getJson<any>('data/visibility-2014-summary.json'),
    getJson<any>('data/drift-buoys.json'),
    getJson<GeoCollection>('data/crash-sites.geojson'),
    getJson<GeoCollection>('data/crash-context.geojson'),
    getJson<any>('data/crash-data.json'),
  ]);

  const flight = buildFlightModel(flightFile, radar);

  // ---- debris items: 19 located finds + 2 assessed finds with no published coordinates
  const pieces: any[] = debrisCatalogue?.pieces ?? [];
  const imageIndex: Record<string, any> = debrisImages?.items ?? debrisImages ?? {};
  const items: DebrisItem[] = [];
  for (const f of debris.features) {
    const p = f.properties;
    const [lon, lat] = f.geometry.coordinates;
    const cat = pieces.find(
      (c) =>
        c.lat != null &&
        c.lon != null &&
        Math.abs(c.lat - lat) < 0.02 &&
        Math.abs(c.lon - lon) < 0.02 &&
        (c.found === p.found || c.item === p.item),
    );
    items.push({
      id: p.id,
      num: p.num,
      tier: p.tier,
      item: p.item,
      place: p.place,
      found: p.found,
      classification: p.classification,
      lat,
      lon,
      catalogId: cat?.id,
      catalogue: cat,
      uncertaintyKm: p.uncertainty_km,
      positionBasis: p.position_basis,
      source: p.source,
      page: p.page,
      image: cat && imageIndex[cat.id]?.hosted ? assetUrl(`images/debris/${cat.id}-full.webp`) : undefined,
      imageCredit: cat ? imageIndex[cat.id]?.image_credit : undefined,
    });
  }
  const extraNums = ['20', '21'];
  const extras = pieces.filter((p) => p.id === 'item-16' || p.id === 'item-18');
  extras.forEach((c, i) => {
    items.push({
      id: `debris-unlocated-${c.id}`,
      num: extraNums[i],
      tier: c.tier,
      item: c.item,
      place: `${c.place}${c.country ? `, ${c.country}` : ''}`,
      found: c.found,
      classification: c.tier,
      lat: null,
      lon: null,
      catalogId: c.id,
      catalogue: c,
      source: 'SIR; Malaysian summary of possible debris (30 Dec 2018)',
      image: imageIndex[c.id]?.hosted ? assetUrl(`images/debris/${c.id}-full.webp`) : undefined,
      imageCredit: imageIndex[c.id]?.image_credit,
      unlocatedNote:
        'Assessed by the Malaysian investigation team, but no find coordinates or precise beach location were published for this piece.',
    });
  });

  const excludedItems = debrisExcluded.features.map((f) => ({
    id: f.properties.id,
    cat: f.properties.cat,
    what: f.properties.what,
    found: f.properties.found,
    place: f.properties.place,
    classification: f.properties.classification,
    source: f.properties.source,
    page: f.properties.page,
    lon: f.geometry.coordinates?.[0],
    lat: f.geometry.coordinates?.[1],
  }));

  return {
    crashSites, crashContext, crashData,
    flight, arcs, arc7, band, inmarsat, atsb, oi2018, oi2018Sites, oi2025,
    estimatesOfficial, estimatesIndependent, debris, debrisExcluded, debrisUncertainty,
    drift, currents, seaState, cloud, radars, pings, airspace, weather, airplane,
    debrisCatalogue, debrisImages, visibilitySummary, driftBuoys, debrisItems: items, excludedItems,
  };
}

// ---------------------------------------------------------------------------
// Weather helpers
// ---------------------------------------------------------------------------

const WEATHER_DATE_START = Date.parse('2014-03-07T00:00:00Z');

export interface WeatherNow {
  pointId: string;
  pointName: string;
  lat: number;
  lon: number;
  hourLabel: string;
  temperature: number | null;
  humidity: number | null;
  precipitation: number | null;
  cloud: number | null;
  windKt: number | null;
  windDir: number | null;
  pressure: number | null;
  code: number | null;
  interpolated: boolean;
}

export function weatherAt(data: Record<string, WeatherPoint>, pointId: string | null, t: number): WeatherNow | null {
  if (!pointId) return null;
  const pt = data[pointId] ?? data.kul;
  if (!pt) return null;
  const h = pt.hourly;
  const start = Date.parse(h.time[0] + 'Z');
  const raw = (t - start) / 3600000;
  if (raw < 0 || raw > h.time.length - 1) {
    // outside API date range: pick nearest available hour
  }
  const clamped = Math.max(0, Math.min(h.time.length - 1, raw));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(h.time.length - 1, i0 + 1);
  const f = clamped - i0;
  const val = (arr: (number | null)[]) => {
    const a = arr[i0];
    const b = arr[i1];
    if (a == null && b == null) return null;
    if (a == null) return b;
    if (b == null) return a;
    return a + (b - a) * f;
  };
  const hourLabel = new Date(t).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  return {
    pointId: pt.id,
    pointName: pt.name,
    lat: pt.lat,
    lon: pt.lon,
    hourLabel,
    temperature: val(h.temperature_2m),
    humidity: val(h.relative_humidity_2m),
    precipitation: val(h.precipitation),
    cloud: val(h.cloud_cover),
    windKt: val(h.wind_speed_10m),
    windDir: val(h.wind_direction_10m),
    pressure: val(h.pressure_msl),
    code: h.weather_code[Math.round(clamped)],
    interpolated: f > 0.01,
  };
}

export { WEATHER_DATE_START };
