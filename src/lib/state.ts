import type { EvidenceLevel } from './evidence';
import type {
  FlightEvent,
  FlightEventsFile,
  GeoCollection,
  Handshake,
  PathPoint,
} from '../types';
import { bearingDeg, clamp, compass16, haversineKm, lerp, nearestPoint } from './geo';
import {
  FAILED_PING,
  LAST_RADAR,
  LAST_SIGNAL,
  LAST_VOICE,
  TAKEOFF,
  fmtClock,
  parseUtc,
} from './time';

export const T_KUL_START = parseUtc('2014-03-07T16:41:43Z');
export const T_TAKEOFF_CLEARANCE = parseUtc('2014-03-07T16:40:37Z');
export const T_LIFTOFF = TAKEOFF;
export const T_IGARI = parseUtc('2014-03-07T17:20:31Z');
export const T_24_END = parseUtc('2014-03-07T18:27:03Z');

export const KUL_RUNWAY_START: [number, number] = [101.722, 2.747];
export const LAST_RADAR_COORD: [number, number] = [96.3408, 6.5777];

export type EventKind = 'radio' | 'radar' | 'satcom' | 'acars' | 'atc' | 'phone' | 'other' | 'unverified';

export interface TimelineEvent extends FlightEvent {
  t: number;
  index: number;
  kind: EventKind;
  phase: FlightPhase;
  handshakeArc?: number;
}

export type FlightPhase = 'preflight' | 'departure' | 'planned' | 'turnback' | 'satellite';

export const PHASE_META: Record<FlightPhase, { label: string; short: string; color: string; start: string }> = {
  preflight: { label: 'Pre-flight & taxi', short: 'Pre-flight', color: '#7f93a3', start: '16:20' },
  departure: { label: 'Departure & climb', short: 'Climb', color: '#5cd7ff', start: '16:41' },
  planned: { label: 'Planned route · contact lost', short: 'Planned route', color: '#ffb454', start: '17:01' },
  turnback: { label: 'Turn-back · military radar only', short: 'Radar only', color: '#ff8a3d', start: '17:21' },
  satellite: { label: 'Satellite corridor · position unknown', short: 'Signals only', color: '#b39bff', start: '18:22' },
};

export function phaseForTime(t: number): FlightPhase {
  if (t < T_KUL_START) return 'preflight';
  if (t < parseUtc('2014-03-07T17:01:17Z')) return 'departure';
  if (t < parseUtc('2014-03-07T17:21:13Z')) return 'planned';
  if (t < LAST_RADAR) return 'turnback';
  return 'satellite';
}

export function kindForEvent(ev: FlightEvent): EventKind {
  const s = `${ev.tracked_by} ${ev.title} ${ev.id}`.toLowerCase();
  if (ev.id.startsWith('X') || ev.confidence === 'low (unverified press report)') return 'unverified';
  if (s.includes('mobile network') || s.includes('mobile phone')) return 'phone';
  if (s.includes('satcom') || s.includes('inmarsat') || s.includes('apu')) return 'satcom';
  if (s.includes('acars')) return 'acars';
  if (s.includes('radar') || s.includes('ssr') || s.includes('primary track') || s.includes('dca kota') || s.includes('p3362') || s.includes('p3415') || s.includes('p3426')) return 'radar';
  if (s.includes('radio') || s.includes('hcm acc') || s.includes('other aircraft') || s.includes('mh386') || s.includes('vietnamese ssr')) return 'radio';
  if (s.includes('atc') || s.includes('lumpur') || s.includes('kl acc')) return 'atc';
  return 'other';
}

export interface TrackSample {
  t: number;
  lon: number;
  lat: number;
  label: string;
  basis: 'acars' | 'radar' | 'pre';
}

export interface HandshakeMeta {
  arc: number;
  t: number;
  time_utc: string;
  initiator: 'Aircraft' | 'Ground station';
  type: string;
  bto: number;
  bfo: number;
  headline: string;
  detail: string;
  evidence: EvidenceLevel;
  rawBto?: number;
  rawBfo?: number;
}

export const ARC_META_BASE: Omit<HandshakeMeta, 't' | 'time_utc' | 'bto' | 'bfo'>[] = [
  {
    arc: 1,
    initiator: 'Aircraft',
    type: 'Log-on request',
    headline: 'The satellite data unit logs on again',
    detail:
      'An aircraft-initiated log-on, about three minutes after the last primary radar return. The SDU had been offline since some point after 17:07:48. The IFE system reconnects at 18:27:03, showing the satellite link is genuinely alive.',
    evidence: 'recorded',
  },
  {
    arc: 2,
    initiator: 'Ground station',
    type: 'Log-on interrogation',
    headline: 'First hourly check — answered',
    detail:
      'The Perth ground station asks whether the terminal is still logged on. The aircraft answers automatically. No position, speed or altitude is carried in the reply.',
    evidence: 'recorded',
  },
  {
    arc: 3,
    initiator: 'Ground station',
    type: 'Log-on interrogation',
    headline: 'Second hourly check — answered',
    detail:
      'A normal response to the hourly interrogation. The changing round-trip delay and Doppler shift are the only new information about the aircraft.',
    evidence: 'recorded',
  },
  {
    arc: 4,
    initiator: 'Ground station',
    type: 'Log-on interrogation',
    headline: 'Third hourly check — answered',
    detail:
      'The terminal is still powered and still pointing its antenna at Inmarsat-3 F1. The burst timing is starting to lengthen, indicating the aircraft is farther from the satellite.',
    evidence: 'recorded',
  },
  {
    arc: 5,
    initiator: 'Ground station',
    type: 'Log-on interrogation',
    headline: 'Fourth hourly check — answered',
    detail:
      'At 22:41 UTC the aircraft is still responding. By now the Inmarsat analysis has enough Doppler measurements to show the aircraft is moving south, away from the northern corridor.',
    evidence: 'recorded',
  },
  {
    arc: 6,
    initiator: 'Ground station',
    type: 'Log-on interrogation',
    headline: 'Fifth hourly check — the last routine reply',
    detail:
      'This is the last scheduled interrogation the aircraft answers. The burst timing places it on a ring that intersects the southern Indian Ocean close to the 7th arc.',
    evidence: 'recorded',
  },
  {
    arc: 7,
    initiator: 'Aircraft',
    type: 'Log-on request',
    headline: 'The last signal: a log-on from a powerless aircraft',
    detail:
      'An aircraft-initiated log-on, eight seconds before the last transmission ever received. Investigators assess that fuel exhaustion stopped the engines and the ram air turbine or APU restored power to the SDU. No flight ID was sent and the IFE did not reconnect. The aircraft probably impacted the ocean close to this time.',
    evidence: 'derived',
  },
];

export interface FlightModel {
  file: FlightEventsFile;
  events: TimelineEvent[];
  track: TrackSample[];
  observedPath: [number, number][];
  pathPoints: PathPoint[];
  handshakeMeta: HandshakeMeta[];
  rawHandshakes: Handshake[];
}

export function buildFlightModel(file: FlightEventsFile, radar: GeoCollection): FlightModel {
  const baseEvents: TimelineEvent[] = file.events.map((ev, i) => {
    const t = parseUtc(ev.time_utc);
    return {
      ...ev,
      t,
      index: i,
      kind: kindForEvent(ev),
      phase: phaseForTime(t),
    };
  });

  // The published event list includes only the first and last of the six ACARS position
  // samples. Add the four intermediate samples (from SIR Table 1.9A, already present in
  // `file.path`) as first-class timeline events so every published fix can be selected.
  const acarsSamples = file.path.filter((p) => /ACARS position sample/i.test(p.label) && p.lat != null && p.lon != null);
  for (const p of acarsSamples) {
    const t = parseUtc(p.time_utc);
    if (baseEvents.some((e) => Math.abs(e.t - t) < 1000)) continue;
    const m = p.label.match(/sample (\d)\/6/);
    const n = m ? Number(m[1]) : 0;
    const printedNote =
      n === 5
        ? ' The SIR prints longitude 102.434 for this sample; 102.534 is used here (the value in the raw ACARS downlink and consistent with the straight track).'
        : n === 4
          ? ''
          : '';
    const ev: FlightEvent = {
      id: `E02-${n}`,
      time_utc: p.time_utc,
      lat: p.lat,
      lon: p.lon,
      confidence: 'high',
      tracked_by: 'ACARS (sample sent in the 17:07:29 UTC position report)',
      title: `ACARS position sample ${n}/6`,
      detail: `Five-minute position sample in the 17:07:29 UTC ACARS report: ${Math.abs(p.lat as number).toFixed(3)}°${(p.lat as number) >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon as number).toFixed(3)}°${(p.lon as number) >= 0 ? 'E' : 'W'}.${printedNote}`,
      source: 'Malaysian ICAO Annex 13 Safety Investigation Team, Safety Investigation Report MH370 (9M-MRO), MH370/01/2018, issued 2 July 2018 ("SIR")',
      page: 'p.113 (PDF p.159), Table 1.9A',
    };
    baseEvents.push({
      ...ev,
      t,
      index: 0,
      kind: 'acars',
      phase: phaseForTime(t),
    });
  }

  const events: TimelineEvent[] = baseEvents.sort((a, b) => a.t - b.t).map((e, i) => ({ ...e, index: i }));

  // ---- track samples before radar loss -------------------------------------
  const track: TrackSample[] = [];
  const acars = file.path.filter((p) => p.time_utc && p.lat != null && p.lon != null && p.label.includes('ACARS'));
  for (const p of acars) {
    track.push({
      t: parseUtc(p.time_utc),
      lon: p.lon as number,
      lat: p.lat as number,
      label: p.label,
      basis: 'acars',
    });
  }
  const beforeIgari = file.path.find((p) => p.label.includes('8.6 nm before IGARI'));
  if (beforeIgari && beforeIgari.lat != null && beforeIgari.lon != null) {
    track.push({
      t: parseUtc(beforeIgari.time_utc),
      lon: beforeIgari.lon,
      lat: beforeIgari.lat,
      label: beforeIgari.label,
      basis: 'acars',
    });
  }
  track.push({
    t: T_IGARI,
    lon: 103.585,
    lat: 6.93667,
    label: 'IGARI — last common SSR / AIP waypoint',
    basis: 'acars',
  });

  // ---- traced radar track from DSTG Fig. 4.1 -------------------------------
  const radarFeature = radar.features.find((f) => f.properties?.kind === 'radar-track') ?? radar.features[0];
  const coords: [number, number][] = radarFeature?.geometry?.coordinates ?? [];
  const times: string[] = radarFeature?.properties?.times_utc ?? [];
  for (let i = 0; i < coords.length; i++) {
    const [lon, lat] = coords[i];
    const t = parseUtc(times[i] ?? times[times.length - 1] ?? '2014-03-07T17:21:00Z');
    // Skip a duplicate IGARI sample if present.
    const prev = track[track.length - 1];
    if (prev && Math.abs(prev.t - t) < 500 && haversineKm([prev.lon, prev.lat], [lon, lat]) < 0.5) {
      prev.basis = 'radar';
      prev.label = 'IGARI — radar trace begins';
      continue;
    }
    track.push({
      t,
      lon,
      lat,
      label: i === coords.length - 1 ? 'Last military radar position (10 NM past MEKAR)' : 'Radar track (traced from DSTG Fig. 4.1)',
      basis: 'radar',
    });
  }
  track.sort((a, b) => a.t - b.t);

  // observed path for drawing (runway start + fixes + radar track)
  const observedPath: [number, number][] = [KUL_RUNWAY_START, ...track.map((s) => [s.lon, s.lat] as [number, number])];
  // de-duplicate consecutive identical points
  const cleanPath: [number, number][] = [];
  for (const c of observedPath) {
    const prev = cleanPath[cleanPath.length - 1];
    if (!prev || haversineKm(prev, c) > 0.001) cleanPath.push(c);
  }

  // ---- handshake metadata from Ashton et al. rows used for arcs -------------
  const arcRows = file.handshakes.filter((h) => h.use_for_arc && h.arc != null);
  const handshakeMeta: HandshakeMeta[] = ARC_META_BASE.map((base) => {
    const row = arcRows.find((h) => h.arc === base.arc);
    const t = parseUtc(row?.time_utc ?? '2014-03-07T18:25:27Z');
    return {
      ...base,
      t,
      time_utc: row?.time_utc ?? '',
      bto: row?.bto_us ?? 0,
      bfo: row?.bfo_hz ?? 0,
    };
  });

  return {
    file,
    events,
    track,
    observedPath: cleanPath,
    pathPoints: file.path,
    handshakeMeta,
    rawHandshakes: file.handshakes,
  };
}

// ---------------------------------------------------------------------------
// Position along the observed / traced track
// ---------------------------------------------------------------------------

export interface TrackPosition {
  lon: number;
  lat: number;
  heading: number;
  speedKt: number | null;
  basis: 'pre' | 'acars' | 'radar';
  interpolated: boolean;
  segmentLabel: string;
}

export function positionAt(t: number, model: FlightModel): TrackPosition {
  const { track } = model;
  if (t < track[0].t) {
    return {
      lon: KUL_RUNWAY_START[0],
      lat: KUL_RUNWAY_START[1],
      heading: 326,
      speedKt: null,
      basis: 'pre',
      interpolated: false,
      segmentLabel: 'Kuala Lumpur International Airport · runway 32R',
    };
  }
  const last = track[track.length - 1];
  if (t >= last.t) {
    const prev = track[track.length - 2] ?? last;
    return {
      lon: last.lon,
      lat: last.lat,
      heading: bearingDeg([prev.lon, prev.lat], [last.lon, last.lat]),
      speedKt: null,
      basis: last.basis,
      interpolated: false,
      segmentLabel: last.label,
    };
  }
  // binary search
  let lo = 0;
  let hi = track.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (track[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = track[lo];
  const b = track[hi];
  const frac = clamp((t - a.t) / (b.t - a.t), 0, 1);
  const distKm = haversineKm([a.lon, a.lat], [b.lon, b.lat]);
  const speedKt = (distKm / ((b.t - a.t) / 3600000)) / 1.852;
  return {
    lon: lerp(a.lon, b.lon, frac),
    lat: lerp(a.lat, b.lat, frac),
    heading: bearingDeg([a.lon, a.lat], [b.lon, b.lat]),
    speedKt: Number.isFinite(speedKt) ? speedKt : null,
    basis: b.basis,
    interpolated: true,
    segmentLabel: b.label,
  };
}

/** Coordinates along the observed path up to time t, for the bright progress trail. */
export function progressPathAt(t: number, model: FlightModel): [number, number][] | null {
  if (t < T_KUL_START) return null;
  const pos = positionAt(t, model);
  const pts: [number, number][] = [KUL_RUNWAY_START];
  for (const s of model.track) {
    if (s.t <= t) pts.push([s.lon, s.lat]);
    else break;
  }
  if (t < LAST_RADAR) pts.push([pos.lon, pos.lat]);
  return pts;
}

// ---------------------------------------------------------------------------
// Active arc & nearest event
// ---------------------------------------------------------------------------

export function activeArcAt(t: number, model: FlightModel): number | null {
  let arc: number | null = null;
  for (const h of model.handshakeMeta) if (h.t <= t) arc = h.arc;
  return arc;
}

export function nearestEvent(t: number, model: FlightModel): TimelineEvent {
  let chosen = model.events[0];
  for (const ev of model.events) {
    if (ev.t <= t) chosen = ev;
    else break;
  }
  return chosen;
}

export function eventById(model: FlightModel, id: string | null | undefined): TimelineEvent | null {
  if (!id) return null;
  return model.events.find((e) => e.id === id) ?? null;
}

// ---------------------------------------------------------------------------
// Aircraft state at an instant
// ---------------------------------------------------------------------------

export interface StateValue {
  value: string;
  sub?: string;
  status: 'ok' | 'warn' | 'bad' | 'unknown';
  evidence: EvidenceLevel;
}

export interface AircraftState {
  phase: FlightPhase;
  phaseLabel: string;
  elapsedMs: number;
  sinceTakeoffMs: number;
  position: TrackPosition | null; // null once only satellite data remains
  hasPosition: boolean;
  positionBasis: string;
  altitude: StateValue;
  speed: StateValue;
  heading: StateValue;
  fuel: StateValue;
  transponder: StateValue;
  acars: StateValue;
  satcom: StateValue;
  radar: StateValue;
  radio: StateValue;
  weatherPointId: string | null;
  activeArc: number | null;
}

const FORECAST_START = parseUtc('2014-03-07T16:41:43Z');

function climbingAltitude(t: number): StateValue {
  const tf = (s: string) => parseUtc(s);
  if (t < T_LIFTOFF) {
    return { value: '0 ft', sub: 'On the ground · take-off roll', status: 'ok', evidence: 'recorded' };
  }
  const phases: { from: number; to: number; a: number; b: number; sub: string }[] = [
    { from: tf('2014-03-07T16:42:00Z'), to: tf('2014-03-07T16:46:58Z'), a: 0, b: 18000, sub: 'Cleared FL180 at 16:42:05 · interpolated' },
    { from: tf('2014-03-07T16:46:58Z'), to: tf('2014-03-07T16:50:08Z'), a: 18000, b: 25000, sub: 'Cleared FL250 at 16:46:58 · interpolated' },
    { from: tf('2014-03-07T16:50:08Z'), to: tf('2014-03-07T17:01:17Z'), a: 25000, b: 35000, sub: 'Cleared FL350 at 16:50:08 · interpolated' },
  ];
  for (const p of phases) {
    if (t >= p.from && t < p.to) {
      const v = Math.round(lerp(p.a, p.b, (t - p.from) / (p.to - p.from)) / 100) * 100;
      return { value: `${v.toLocaleString('en-US')} ft`, sub: p.sub, status: 'ok', evidence: 'derived' };
    }
  }
  return { value: '35,000 ft', sub: 'FL350 · confirmed 17:01:17 and 17:07:56', status: 'ok', evidence: 'recorded' };
}

function nearestWeatherPoint(lon: number, lat: number): string {
  const pts = [
    { id: 'kul', lon: 101.7099, lat: 2.7456 },
    { id: 'igari', lon: 103.585, lat: 6.9367 },
    { id: 'turn', lon: 103.75, lat: 7.2 },
    { id: 'kota_bharu', lon: 102.25, lat: 6.2 },
    { id: 'penang', lon: 100.29, lat: 5.22 },
    { id: 'pulau_perak', lon: 98.93, lat: 5.68 },
    { id: 'mekar', lon: 96.3408, lat: 6.5777 },
  ];
  return nearestPoint(lon, lat, pts)?.id ?? 'kul';
}

export function getAircraftState(t: number, model: FlightModel): AircraftState {
  const phase = phaseForTime(t);
  const pos = t < LAST_RADAR ? positionAt(t, model) : null;
  const activeArc = activeArcAt(t, model);

  // ---- altitude -------------------------------------------------------------
  let altitude: StateValue;
  if (t < T_LIFTOFF) {
    altitude = t < T_KUL_START
      ? { value: '0 ft', sub: 'On the ground at KLIA', status: 'ok', evidence: 'recorded' }
      : climbingAltitude(t);
  } else if (t < parseUtc('2014-03-07T17:01:17Z')) {
    altitude = climbingAltitude(t);
  } else if (t < parseUtc('2014-03-07T17:21:13Z')) {
    altitude = { value: '35,000 ft', sub: 'FL350 · confirmed 17:07:56 (ACARS 35,004 ft)', status: 'ok', evidence: 'recorded' };
  } else if (t < LAST_RADAR) {
    altitude = {
      value: 'Not published',
      sub: 'No official altitude after the turn; radar readings unreliable',
      status: 'unknown',
      evidence: 'official',
    };
  } else {
    altitude = {
      value: 'Not published',
      sub: 'No altitude data after radar loss',
      status: 'unknown',
      evidence: 'official',
    };
  }

  // ---- speed & heading -------------------------------------------------------
  let speed: StateValue;
  let heading: StateValue;
  if (pos) {
    if (pos.basis === 'pre') {
      speed = { value: '—', sub: 'Taxi / take-off roll speed not in the public log', status: 'unknown', evidence: 'official' };
      heading = { value: '—', sub: 'Runway 32R', status: 'unknown', evidence: 'official' };
    } else if (pos.speedKt != null) {
      const rounded = Math.round(pos.speedKt / 5) * 5;
      const basis = pos.basis === 'radar' ? 'Derived from traced radar positions (≈±1–2 min times)' : 'Derived from published ACARS fixes (5-min samples)';
      speed = { value: `${rounded} kt`, sub: basis, status: 'ok', evidence: 'derived' };
      heading = {
        value: `${String(Math.round(pos.heading)).padStart(3, '0')}°`,
        sub: `Track ${compass16(pos.heading)} · derived from positions`,
        status: 'ok',
        evidence: 'derived',
      };
    } else {
      speed = { value: '—', sub: 'Not published', status: 'unknown', evidence: 'official' };
      heading = { value: '—', sub: 'Not published', status: 'unknown', evidence: 'official' };
    }
  } else {
    speed = {
      value: '—',
      sub: 'No position or speed data; BTO gives distance only',
      status: 'unknown',
      evidence: 'official',
    };
    heading = {
      value: '—',
      sub: 'BFO analysis indicates a southerly track, not an instantaneous heading',
      status: 'unknown',
      evidence: 'official',
    };
  }

  // ---- fuel -------------------------------------------------------------------
  let fuel: StateValue;
  if (t < parseUtc('2014-03-07T17:07:29Z')) {
    fuel = {
      value: '49,700 kg',
      sub: 'Flight-deck indication after refuelling (plan: 49,100 kg take-off fuel)',
      status: 'ok',
      evidence: 'recorded',
    };
  } else if (t < parseUtc('2014-03-08T00:12:00Z')) {
    fuel = {
      value: '43,800 kg',
      sub: 'Last reported at 17:07:29 · endurance to ≈00:12 UTC',
      status: 'warn',
      evidence: 'recorded',
    };
  } else {
    fuel = {
      value: t < LAST_SIGNAL ? '≈ exhausted' : '0 (presumed)',
      sub: 'Fuel model: endurance to ≈00:12; APU start estimated ≈00:17:30',
      status: 'bad',
      evidence: 'derived',
    };
  }

  // ---- transponder / radar / radio ---------------------------------------------
  let transponder: StateValue;
  if (t < parseUtc('2014-03-07T16:42:27Z')) {
    transponder = { value: 'On', sub: 'Aircraft on the ground; SSR contact from 16:42:27', status: 'ok', evidence: 'recorded' };
  } else if (t < LAST_RADAR) {
    transponder = { value: 'Active', sub: 'Mode S · SSR returns tracked until 17:21:13', status: 'ok', evidence: 'recorded' };
  } else {
    transponder = { value: 'No return', sub: 'Last SSR symbol 17:21:13; not detected after', status: 'bad', evidence: 'recorded' };
  }

  let radar: StateValue;
  if (t < parseUtc('2014-03-07T16:42:27Z')) {
    radar = { value: 'On ground', sub: 'Radar tracking begins 16:42:27', status: 'unknown', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T17:21:13Z')) {
    radar = { value: 'ATC + military', sub: 'Secondary and primary radar coverage', status: 'ok', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:03:09Z')) {
    radar = { value: 'Military only', sub: 'Primary radar; intermittent coverage', status: 'warn', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:15:25Z')) {
    radar = { value: 'Radar gap', sub: 'No primary radar data for 12 min 16 s', status: 'warn', evidence: 'recorded' };
  } else if (t < LAST_RADAR) {
    radar = { value: 'Military only', sub: 'Last primary return 18:22:12', status: 'warn', evidence: 'recorded' };
  } else {
    radar = { value: 'No contact', sub: 'No radar detection after 18:22:12', status: 'bad', evidence: 'recorded' };
  }

  let radio: StateValue;
  if (t < parseUtc('2014-03-07T17:19:30Z')) {
    radio = { value: 'In contact', sub: 'KL ACC / Lumpur Radio · 132.6 MHz', status: 'ok', evidence: 'recorded' };
  } else {
    radio = { value: 'Lost', sub: 'Last voice transmission 17:19:30', status: 'bad', evidence: 'recorded' };
  }

  // ---- ACARS -------------------------------------------------------------------
  let acars: StateValue;
  if (t < parseUtc('2014-03-07T17:07:48Z')) {
    acars = { value: 'Reporting', sub: 'Last position report 17:07:29, received 17:07:48', status: 'ok', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:03:41Z')) {
    acars = { value: 'Silent', sub: 'No ACARS since 17:07:48', status: 'warn', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:25:27Z')) {
    acars = { value: 'Link down', sub: 'ACARS uplink unanswered at 18:03:41', status: 'bad', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:43:33Z')) {
    acars = { value: 'SDU back', sub: 'Log-on; IFE data connections at 18:27:03; no position report', status: 'warn', evidence: 'recorded' };
  } else {
    acars = { value: 'No position reports', sub: 'Last ODC ACARS retransmission 18:43:33', status: 'bad', evidence: 'recorded' };
  }

  // ---- SATCOM / SDU -------------------------------------------------------------
  let satcom: StateValue;
  const nextArc = model.handshakeMeta.find((h) => h.t > t);
  const nearNext = nextArc && nextArc.t - t < 120000;
  const lastArc = [...model.handshakeMeta].reverse().find((h) => h.t <= t);
  if (t < parseUtc('2014-03-07T17:07:48Z')) {
    satcom = { value: 'Online', sub: 'SDU logged on at 16:00:13 UTC', status: 'ok', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:03:41Z')) {
    satcom = { value: 'No downlink', sub: 'Last ACARS 17:07:48; link fails 18:03:41', status: 'warn', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:25:27Z')) {
    satcom = { value: 'Link down', sub: 'SDU offline; reason not established', status: 'bad', evidence: 'recorded' };
  } else if (t < parseUtc('2014-03-07T18:25:34Z')) {
    satcom = { value: 'Log-on request', sub: 'Aircraft-initiated · handshake 1 · arc 1', status: 'ok', evidence: 'recorded' };
  } else if (t >= parseUtc('2014-03-08T01:15:56Z')) {
    satcom = { value: 'No response', sub: 'GES interrogations at 01:15:56–01:16:15 unanswered', status: 'bad', evidence: 'recorded' };
  } else if (t >= parseUtc('2014-03-08T00:19:37Z')) {
    satcom = { value: 'Last transmission', sub: 'Log-on acknowledge 00:19:37 · BFO −2 Hz', status: 'bad', evidence: 'recorded' };
  } else if (t >= parseUtc('2014-03-08T00:19:29Z')) {
    satcom = { value: 'Final log-on', sub: 'Aircraft-initiated · arc 7 · BTO 18,400 µs', status: 'bad', evidence: 'recorded' };
  } else if (t >= parseUtc('2014-03-08T00:17:30Z')) {
    satcom = { value: 'Power interruption', sub: 'Estimated APU start 00:17:30; SDU reboot', status: 'warn', evidence: 'derived' };
  } else if (nearNext && nextArc) {
    satcom = { value: 'Handshake due', sub: `Arc ${nextArc.arc} · interrogation expected` , status: 'ok', evidence: 'recorded' };
  } else if (lastArc) {
    satcom = { value: 'Logged on', sub: `Hourly interrogations answered · last arc ${lastArc.arc}`, status: 'ok', evidence: 'recorded' };
  } else {
    satcom = { value: 'Logged on', sub: 'SDU online', status: 'ok', evidence: 'recorded' };
  }

  // weather anchor
  let weatherPointId: string | null = null;
  if (pos) weatherPointId = nearestWeatherPoint(pos.lon, pos.lat);
  else if (activeArc != null) weatherPointId = 'arc35.6';

  return {
    phase,
    phaseLabel: PHASE_META[phase].label,
    elapsedMs: Math.max(0, t - FLIGHT_ORIGIN),
    sinceTakeoffMs: t - TAKEOFF,
    position: pos,
    hasPosition: pos != null,
    positionBasis: pos?.segmentLabel ?? 'No position after 18:22:12 UTC — only satellite timing',
    altitude,
    speed,
    heading,
    fuel,
    transponder,
    acars,
    satcom,
    radar,
    radio,
    weatherPointId,
    activeArc,
  };
}

export const FLIGHT_ORIGIN = parseUtc('2014-03-07T16:20:00Z');

export function lastSignalElapsed(t: number): string {
  return fmtClock(t, 'UTC');
}
