export type ChapterId = 'flight' | 'signals' | 'search' | 'debris' | 'aircraft' | 'chronology' | 'crash';
export type TimeZoneMode = 'UTC' | 'MYT';
export type BasemapId = 'relief' | 'satellite' | 'night';

export interface FlightEvent {
  id: string;
  time_utc: string;
  time_myt?: string;
  lat: number | null;
  lon: number | null;
  position_basis?: string;
  confidence: 'high' | 'medium' | 'low' | string;
  tracked_by: string;
  title: string;
  detail: string;
  source: string;
  page?: string;
  audio?: string;
  audio_s?: number;
  printed?: Record<string, number>;
  correction?: string;
}

export interface PathPoint {
  lat: number;
  lon: number;
  time_utc: string;
  label: string;
  basis: string;
  source?: string;
  page?: string;
}

export interface Handshake {
  time_utc: string;
  type: string;
  bto_us: number | null;
  bfo_hz: number | null;
  source: string;
  table?: string;
  arc: number | null;
  use_for_arc: boolean;
}

export interface Waypoint {
  name: string;
  lat: number | null;
  lon: number | null;
  source?: string;
  method?: string;
  confidence?: string;
}

export interface FlightEventsFile {
  meta: Record<string, unknown>;
  events: FlightEvent[];
  path: PathPoint[];
  path_segments: Record<string, string>[];
  handshakes: Handshake[];
  waypoints: Waypoint[];
}

export type GeoFeature = {
  type: 'Feature';
  id?: string | number;
  geometry: { type: string; coordinates: any };
  properties: Record<string, any>;
};

export type GeoCollection = {
  type: 'FeatureCollection';
  features: GeoFeature[];
  metadata?: Record<string, any>;
  shared?: number;
};

export interface DebrisItem {
  id: string;
  num: string;
  tier: 'confirmed' | 'almost certain' | 'highly likely' | 'likely' | string;
  item: string;
  place: string;
  found: string;
  classification: string;
  lat: number | null;
  lon: number | null;
  catalogId?: string;
  catalogue?: Record<string, any>;
  uncertaintyKm?: number;
  positionBasis?: string;
  source?: string;
  page?: string;
  image?: string;
  imageCredit?: string;
  unlocatedNote?: string;
}

export interface SearchProgramme {
  id: string;
  years: string;
  name: string;
  lead: string;
  status: 'complete' | 'ongoing' | 'suspended';
  statusLabel: string;
  summary: string;
  stats: { label: string; value: string }[];
  detail: string;
  layers: string[];
  focus: [[number, number], [number, number]];
  sources: string[];
  accent: string;
}

export interface ChronologyItem {
  date: string;
  dateLabel: string;
  category: 'Flight' | 'Search' | 'Investigation' | 'Debris' | 'Policy';
  title: string;
  detail: string;
  refs: string[];
  location?: [number, number];
  zoom?: number;
  chapter?: ChapterId;
  eventId?: string;
}
