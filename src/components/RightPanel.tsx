import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Compass,
  Droplets,
  ExternalLink,
  Fuel,
  Gauge,
  HelpCircle,
  Image as ImageIcon,
  Info,
  MapPin,
  Navigation,
  PhoneCall,
  Radar,
  Radio,
  Satellite,
  Thermometer,
  Waves,
  Wifi,
  Wind,
  X,
  XCircle,
} from 'lucide-react';
import type { DebrisItem, SearchProgramme, TimeZoneMode } from '../types';
import type { AtlasData, WeatherNow } from '../lib/data';
import { weatherAt } from '../lib/data';
import type { MapSelection } from './MapView';
import {
  EVIDENCE_COLOR,
  EVIDENCE_LABEL,
} from '../lib/evidence';
import {
  ARC_META_BASE,
  PHASE_META,
  T_LIFTOFF,
  type AircraftState,
  type FlightModel,
  type HandshakeMeta,
  type StateValue,
  type TimelineEvent,
} from '../lib/state';
import {
  LAST_RADAR,
  LAST_SIGNAL,
  FAILED_PING,
  fmtClock,
  fmtDate,
  fmtDuration,
} from '../lib/time';
import { EvidenceBadge, SectionLabel, SourceLink, TierBadge, firstUrlInSource, formatCoord, shortSourceLabel } from './ui';

interface RightPanelProps {
  chapter: string;
  data: AtlasData;
  time: number;
  tz: TimeZoneMode;
  state: AircraftState;
  event: TimelineEvent | null;
  activeArc: number | null;
  selectedHandshake: number | null;
  selectedProgramme: SearchProgramme | null;
  selectedDebris: DebrisItem | null;
  mapSelection: MapSelection | null;
  open?: boolean;
  onClose?: () => void;
  onClearMapSelection?: () => void;
  onSelectHandshake?: (arc: number) => void;
}

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

function StatusGlyph({ status }: { status: StateValue['status'] }) {
  if (status === 'ok') return <CheckCircle2 size={13} />;
  if (status === 'warn') return <AlertTriangle size={13} />;
  if (status === 'bad') return <XCircle size={13} />;
  return <HelpCircle size={13} />;
}

const STATUS_COLOR: Record<StateValue['status'], string> = {
  ok: '#84e39b',
  warn: '#ffd166',
  bad: '#ff6b7a',
  unknown: '#8c9daa',
};

function StateCell({
  label,
  value,
  icon,
  sub,
  status,
  evidence,
}: {
  label: string;
  value: StateValue;
  icon: React.ReactNode;
  sub?: string;
  status?: string;
  evidence?: string;
}) {
  return (
    <div className="state-cell" title={sub ?? value.sub}>
      <div className="state-cell-top">
        <span className="state-cell-label">{icon}{label}</span>
        <span className="state-status" style={{ color: STATUS_COLOR[value.status] }}><StatusGlyph status={value.status} /></span>
      </div>
      <div className="state-cell-value">{value.value}</div>
      <div className="state-cell-sub">{sub ?? value.sub}</div>
      <div className="state-cell-foot">
        <span className="ev-mini" style={{ color: EVIDENCE_COLOR[value.evidence] }}>
          <i style={{ background: EVIDENCE_COLOR[value.evidence] }} />
          {EVIDENCE_LABEL[value.evidence]}
        </span>
      </div>
    </div>
  );
}

function SensorRow({ label, value, icon }: { label: string; value: StateValue; icon: React.ReactNode }) {
  return (
    <div className="sensor-row" title={value.sub}>
      <span className="sensor-icon" style={{ color: STATUS_COLOR[value.status] }}>{icon}</span>
      <span className="sensor-label">{label}</span>
      <span className="sensor-value" style={{ color: STATUS_COLOR[value.status] }}>{value.value}</span>
      <span className="sensor-sub">{value.sub}</span>
    </div>
  );
}

function WeatherCard({ w, anchorNote, tz }: { w: WeatherNow | null; anchorNote?: string; tz: TimeZoneMode }) {
  if (!w) return null;
  return (
    <div className="weather-card">
      <div className="weather-head">
        <span className="weather-title"><Cloud size={14} /> Weather · ERA5 reanalysis</span>
        <span className="weather-hour">{w.hourLabel}</span>
      </div>
      <div className="weather-grid">
        <div><Thermometer size={13} /><strong>{w.temperature != null ? `${w.temperature.toFixed(1)}°C` : '—'}</strong><span>2 m temp</span></div>
        <div><Wind size={13} /><strong>{w.windKt != null ? `${Math.round(w.windKt)} kt` : '—'}</strong><span>from {w.windDir != null ? `${Math.round(w.windDir)}°` : '—'}</span></div>
        <div><Cloud size={13} /><strong>{w.cloud != null ? `${Math.round(w.cloud)}%` : '—'}</strong><span>cloud cover</span></div>
        <div><Droplets size={13} /><strong>{w.precipitation != null ? `${w.precipitation.toFixed(1)} mm` : '—'}</strong><span>precip.</span></div>
      </div>
      <div className="weather-foot">
        <span><strong>{w.pointName}</strong>{anchorNote ? ` · ${anchorNote}` : ''}</span>
        <span>{w.humidity != null ? `RH ${Math.round(w.humidity)}%` : ''}{w.pressure != null ? ` · ${Math.round(w.pressure)} hPa` : ''}</span>
      </div>
      <p className="tiny-note">
        ERA5 hourly reanalysis, interpolated linearly to the playback time at {formatCoord(w.lat, w.lon, 2)}. Model values are not observations at the aircraft. Official weather reports for the known flight found no significant weather at the last civil radar point.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Now panel (flight & signals)
// ---------------------------------------------------------------------------

function SignalSnapshot({ handshake, tz }: { handshake: HandshakeMeta; tz: TimeZoneMode }) {
  const h = handshake;
  return (
    <div className={`signal-snap ${h.arc === 7 ? 'seven' : ''}`}>
      <div className="signal-snap-head">
        <span><Satellite size={13} /> SATCOM · handshake {h.arc}</span>
        <span className="mono-dim">{fmtClock(h.t, tz, true)} {tz}</span>
      </div>
      <div className="signal-snap-grid">
        <div><span>BTO</span><strong>{h.bto.toLocaleString('en-US')} µs</strong></div>
        <div><span>BFO</span><strong>{h.bfo} Hz</strong></div>
        <div><span>Initiator</span><strong>{h.initiator}</strong></div>
      </div>
      <p>{h.detail}</p>
    </div>
  );
}

function NowPanel({
  data,
  time,
  tz,
  state,
  event,
  activeArc,
}: {
  data: AtlasData;
  time: number;
  tz: TimeZoneMode;
  state: AircraftState;
  event: TimelineEvent | null;
  activeArc: number | null;
}) {
  const weather = weatherAt(data.weather, state.weatherPointId, time);
  const handshake = activeArc != null ? data.flight.handshakeMeta.find((h) => h.arc === activeArc) : null;
  const sourceRef = event ? eventSourceRef(event) : null;
  const sourceUrl = event ? firstUrlInSource(event.source) : null;
  const anchorNote = !state.hasPosition && activeArc != null ? 'fixed illustrative point; actual latitude on the arc unknown' : undefined;

  return (
    <>
      <div className="now-head">
        <div className="now-kicker">
          <span className="eyebrow-num">{state.phase === 'satellite' ? 'SAT' : 'NOW'}</span>
          <span>{fmtDate(time, tz)} · {fmtClock(time, tz, true)} {tz}</span>
          <span className="phase-chip" style={{ color: PHASE_META[state.phase].color, borderColor: `${PHASE_META[state.phase].color}44` }}>
            {PHASE_META[state.phase].short}
          </span>
        </div>
        <h2>{event?.title ?? 'At the gate in Kuala Lumpur'}</h2>
        <p className="now-detail">{event?.detail ?? 'Before push-back: the aircraft is at Kuala Lumpur International Airport with 239 people aboard. The playback timeline begins at 16:20 UTC; the first recorded event is the route clearance at 16:26:39 UTC.'}</p>
        {event && (
          <div className="now-meta">
            <span className="meta-item"><Radio size={11} /> {event.tracked_by}</span>
            {event.lat != null && event.lon != null ? (
              <span className="meta-item"><MapPin size={11} /> {formatCoord(event.lat, event.lon, 3)}</span>
            ) : (
              <span className="meta-item muted"><MapPin size={11} /> {state.phase === 'satellite' ? 'No position published' : 'No coordinates tied to this event'}</span>
            )}
            <span className={`meta-item conf-${event.confidence.startsWith('low') ? 'low' : event.confidence}`}>
              {event.confidence === 'low (unverified press report)' ? 'Unverified' : event.confidence === 'low' ? 'Low confidence' : event.confidence === 'medium' ? 'Medium confidence' : 'High confidence'}
            </span>
          </div>
        )}
        {event && (
          <div className="now-source">
            {sourceRef ? <SourceLink refId={sourceRef} page={event.page} /> : sourceUrl ? (
              <a className="source-link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={12} /><span>{shortSourceLabel(event.source)}{event.page ? ` · ${event.page}` : ''}</span>
              </a>
            ) : (
              <span className="source-link static"><Activity size={12} /><span>{shortSourceLabel(event.source)}{event.page ? ` · ${event.page}` : ''}</span></span>
            )}
          </div>
        )}
        {event?.correction && (
          <p className="correction-note"><Info size={12} /> {event.correction}</p>
        )}
      </div>

      <div className="right-scroll">
        {handshake && <SignalSnapshot handshake={handshake} tz={tz} />}

        <SectionLabel right={<span className="mono-dim">state at playback time</span>}>Aircraft state</SectionLabel>
        <div className="state-grid">
          <StateCell label="Altitude" icon={<Navigation size={12} />} value={state.altitude} />
          <StateCell label="Ground speed" icon={<Gauge size={12} />} value={state.speed} />
          <StateCell label="Heading" icon={<Compass size={12} />} value={state.heading} />
          <StateCell label="Fuel" icon={<Fuel size={12} />} value={state.fuel} />
        </div>

        <div className="sensor-card">
          <SensorRow label="Transponder" icon={<Radar size={13} />} value={state.transponder} />
          <SensorRow label="ACARS" icon={<Activity size={13} />} value={state.acars} />
          <SensorRow label="SATCOM / SDU" icon={<Satellite size={13} />} value={state.satcom} />
          <SensorRow label="Radar contact" icon={<Radar size={13} />} value={state.radar} />
          <SensorRow label="Radio" icon={<PhoneCall size={13} />} value={state.radio} />
        </div>

        {weather && <WeatherCard w={weather} anchorNote={anchorNote} tz={tz} />}

        <div className="official-wx">
          <div className="card-kicker"><Cloud size={13} /> Official weather record · 7–8 March 2014</div>
          <ul>
            <li><b>At the last civil radar point:</b> the 17:32 UTC MTSAT infrared image showed no significant cloud, and the 17:22 UTC meteorological radar showed no rain.</li>
            <li><b>Airfields:</b> METARs for Kota Bharu, Kuala Terengganu, Penang and KLIA at 16:00, 17:00 and 18:00 UTC reported no significant weather phenomena.</li>
            <li><b>Upper air:</b> Kota Bharu soundings at 12:00 UTC (7 Mar) and 00:00 UTC (8 Mar) reported −40 °C and a north-easterly wind of 15 kt or less at 36,000 ft.</li>
            <li><b>Forecast valid 18:00 UTC:</b> no significant adverse weather on the filed route. A westerly jet stream and possible light clear-air turbulence were forecast from 25°N onward toward Beijing; a SIGMET for a thunderstorm north of 27°N applied until 16:45 UTC.</li>
          </ul>
          <div className="inline-sources">
            <SourceLink refId="FI2015" label="Factual Information 2015 · section 1.7" page="pp. 34–36" />
            <SourceLink refId="SIR" label="SIR 2018 · section 1.7" page="pp. 96–100" />
          </div>
        </div>

        {state.phase === 'satellite' && (
          <div className="honesty-note">
            <AlertTriangle size={14} />
            <p>
              <strong>The aircraft’s position is unknown now.</strong> The marker is gone because no radar or position report exists after 18:22:12 UTC. Only the highlighted BTO arc is known: the aircraft was somewhere on it at the instant of the handshake. Speed, heading and altitude are not published for this phase.
            </p>
          </div>
        )}

        <div className="tiny-source-note">
          State values are <span style={{ color: EVIDENCE_COLOR.recorded }}>recorded</span>, <span style={{ color: EVIDENCE_COLOR.derived }}>derived</span> or <span style={{ color: '#8c9daa' }}>unknown</span> as labelled. “Not published” is a finding of this atlas, not a gap to fill by guessing.
        </div>
      </div>
    </>
  );
}

function eventSourceRef(ev: TimelineEvent): string | null {
  const s = ev.source;
  if (s.includes('Radiotelephony Transcript')) return null;
  if (s.includes('Definition of Underwater Search Areas')) return 'ATSB201512';
  if (s.includes('First Principles Review')) return 'ATSB2016FPR';
  // Many SIR-sourced events also cite the ATSB report; the page field begins with "SIR".
  if (s.includes('Safety Investigation Report')) return 'SIR';
  if (s.includes('Operational Search for MH370')) return 'ATSB2017';
  if (s.includes('Ashton')) return 'ASHTON2015';
  return null;
}

// ---------------------------------------------------------------------------
// Handshake detail (Signals)
// ---------------------------------------------------------------------------

function seaStateAt(data: AtlasData, lat: number) {
  let best: any = null;
  let bestD = Infinity;
  for (const f of data.seaState.features) {
    const coords: [number, number][] = f.geometry.coordinates;
    const mid = coords[Math.floor(coords.length / 2)];
    const d = Math.abs(mid[1] - lat);
    if (d < bestD) { bestD = d; best = f; }
  }
  return best?.properties ?? null;
}

function HandshakeDetail({
  data,
  arc,
  tz,
  state,
  time,
  onSelectHandshake,
}: {
  data: AtlasData;
  arc: number;
  tz: TimeZoneMode;
  state: AircraftState;
  time: number;
  onSelectHandshake?: (arc: number) => void;
}) {
  const hs = data.flight.handshakeMeta;
  const h = hs.find((x) => x.arc === arc) ?? hs[6];
  const ss = seaStateAt(data, 35.6);
  const activeArc = state.activeArc;
  return (
    <>
      <div className="now-head">
        <div className="now-kicker">
          <span className="eyebrow-num">ARC {h.arc}</span>
          <span>{fmtDate(h.t, tz)} · {fmtClock(h.t, tz, true)} {tz}</span>
          {h.arc === 7 && <span className="phase-chip" style={{ color: '#ffb454', borderColor: '#ffb45455' }}>The 7th arc</span>}
        </div>
        <h2>{h.headline}</h2>
        <p className="now-detail">{h.detail}</p>
        <div className="now-meta">
          <span className="meta-item"><Satellite size={11} /> Inmarsat-3 F1 → Perth GES</span>
          <span className="meta-item"><ClockSmall /> {h.initiator === 'Aircraft' ? 'Initiated by the aircraft' : 'Initiated by the ground station'}</span>
        </div>
      </div>
      <div className="right-scroll">
        <div className="arc-detail-strip">
          {hs.map((x) => (
            <button
              key={x.arc}
              className={`arc-pip ${x.arc === h.arc ? 'active' : ''} ${x.arc === activeArc ? 'live' : ''} ${x.arc === 7 ? 'seven' : ''}`}
              onClick={() => onSelectHandshake?.(x.arc)}
              title={`Arc ${x.arc} · ${fmtClock(x.t, tz, true)} ${tz}`}
            >
              {x.arc}
            </button>
          ))}
        </div>

        <div className="arc-numbers">
          <div><span>BTO</span><strong>{h.bto.toLocaleString('en-US')} <small>µs</small></strong><em>burst timing offset</em></div>
          <div><span>BFO</span><strong>{h.bfo} <small>Hz</small></strong><em>burst frequency offset</em></div>
          <div><span>ARC</span><strong>{h.arc} <small>of 7</small></strong><em>ring of possible distance</em></div>
        </div>

        <div className="how-block">
          <h4><Info size={13} /> How to read arc {h.arc}</h4>
          <p>
            The BTO fixes the round-trip path length from the Perth ground station, up to Inmarsat-3 F1 and down to the aircraft. Every point at that distance lies on this ring. The aircraft was on the highlighted curve at <strong>{fmtClock(h.t, tz, true)} {tz}</strong> — somewhere on it. The curve on the map is the southern portion; the full ring continues north.
          </p>
          <p className="tiny-note">
            The reference arc assumes the BTO model of Ashton et al. (2015): BTO = 2(|S−G| + |S−A|)/c + bias, with bias −495,679 µs. BTO noise and altitude uncertainty move the ring by a few nautical miles. The ATSB describes ring tolerance as about ±10 km.
          </p>
          <div className="inline-sources">
            <SourceLink refId="ASHTON2015" />
            <SourceLink refId="ATSB2017" />
            <SourceLink refId="OPENMAP" label="Arc computation: open search map" />
          </div>
        </div>

        {h.arc === 7 && (
          <>
            <SectionLabel right={<span className="mono-dim">ERA5 · 00:19 UTC · 35.6°S</span>}>Conditions where the 7th arc crosses 35.6°S</SectionLabel>
            {ss && (
              <div className="arc-weather">
                <div className="arc-weather-head">
                  <span><Waves size={14} /> {ss.hs_m?.toFixed?.(1) ?? ss.hs_m} m significant wave height</span>
                  <span className="tiny-note">sea state 5 · rough</span>
                </div>
                <p>{ss.waves}</p>
                <p><Wind size={12} /> {ss.wind}</p>
                <p><Cloud size={12} /> {ss.light}. Cloud near 00:22 UTC was 100% over this part of the arc (MTSAT-2 infrared).</p>
                <p className="tiny-note">
                  Illustrative fixed point. The actual aircraft position on the arc is unknown, so these are the conditions at one point on the final ring, not measured weather at the aircraft. ERA5 reanalysis; not an observation.
                </p>
                <div className="inline-sources">
                  <SourceLink refId="ERA5" />
                  <SourceLink refId="OPENMAP" label="Sea-state & cloud processing" />
                </div>
              </div>
            )}
            <div className="honesty-note amber">
              <AlertTriangle size={14} />
              <p>
                <strong>What the 7th arc does not tell us.</strong> It is the last ring the aircraft could have been on, not the impact point. Searches since 2014 have concentrated within about 25 NM of it, between roughly 32°S and 39°S. The aircraft could have crossed the ring and travelled farther before hitting the water.
              </p>
            </div>
            <div className="inline-sources pad">
              <SourceLink refId="ATSB2016FPR" />
              <SourceLink refId="CSIRO2017" />
              <SourceLink refId="DSTG2016" />
            </div>
          </>
        )}

        <SectionLabel right={<span className="mono-dim">at {fmtClock(time, tz, true)} {tz}</span>}>Aircraft state at playback time</SectionLabel>
        <div className="sensor-card">
          <SensorRow label="SATCOM / SDU" icon={<Satellite size={13} />} value={state.satcom} />
          <SensorRow label="ACARS" icon={<Activity size={13} />} value={state.acars} />
          <SensorRow label="Fuel" icon={<Fuel size={13} />} value={state.fuel} />
          <SensorRow label="Radar contact" icon={<Radar size={13} />} value={state.radar} />
        </div>
      </div>
    </>
  );
}

function ClockSmall() {
  return <Activity size={11} />;
}

// ---------------------------------------------------------------------------
// Debris detail
// ---------------------------------------------------------------------------

function DebrisDetail({ item, data, onClose }: { item: DebrisItem; data: AtlasData; onClose?: () => void }) {
  const cat = item.catalogue;
  const image = item.image;
  return (
    <>
      <div className="now-head">
        <div className="now-kicker">
          <span className="eyebrow-num">FIND {item.num}</span>
          <TierBadge tier={item.tier} />
          <span>{prettyFound(item.found)}</span>
        </div>
        <h2>{item.item}</h2>
        <p className="now-detail">{item.classification}</p>
      </div>
      <div className="right-scroll">
        {image && (
          <figure className="debris-figure">
            <img src={image} alt={item.item} loading="lazy" />
            <figcaption>{item.imageCredit}</figcaption>
          </figure>
        )}

        <div className="detail-facts">
          <div><span>Found</span><strong>{prettyFound(item.found)}</strong></div>
          <div><span>Place</span><strong>{item.place}</strong></div>
          <div><span>Coordinates</span><strong>{item.lat != null ? formatCoord(item.lat, item.lon, 3) : 'Not published'}</strong></div>
          <div><span>Assessment</span><strong>{item.tier}</strong></div>
        </div>

        {item.unlocatedNote && <p className="correction-note"><Info size={12} /> {item.unlocatedNote}</p>}

        {cat && (
          <div className="catalogue-block">
            <SectionLabel>Investigation notes</SectionLabel>
            {cat.fouling && <p><b>Marine growth</b> {cat.fouling}</p>}
            {cat.afloat_min_days != null && <p><b>Time afloat (lower bound)</b> at least {cat.afloat_min_days} days — {cat.afloat_min_basis}</p>}
            {cat.failure && <p><b>Condition</b> {cat.failure}</p>}
            {cat.side && <p><b>Side / part</b> {cat.side === 'R' ? 'Right' : cat.side === 'L' ? 'Left' : cat.side} · {cat.part ?? '—'}</p>}
            {cat.earliest_seen && <p><b>Earlier sighting</b> {prettyFound(cat.earliest_seen)}</p>}
          </div>
        )}

        <div className="location-basis">
          <SectionLabel>How precise is this location?</SectionLabel>
          <p>{item.positionBasis ?? 'The investigation did not publish GPS coordinates for this find; the marker is placed at the named beach or town and is approximate.'}</p>
          {item.uncertaintyKm && <p className="tiny-note">Approximate uncertainty radius: about {item.uncertaintyKm} km.</p>}
        </div>

        <div className="model-note">
          <Waves size={14} />
          <p>
            Violet lines on the map are <strong>example particle paths</strong> from an open drift model (OSCAR surface currents + MERRA-2 wind). One typical path per find is drawn; none is an observed route. Coastlines and exact beaching are not resolved by the model.
          </p>
        </div>

        <div className="inline-sources">
          <SourceLink refId="SIR" label="SIR 2018 · debris record" page={item.page} />
          <SourceLink refId="ATSB2017" label="ATSB 2017 · debris" />
          <SourceLink refId="OPENMAP" label="Open search map · coordinates & catalogue" />
        </div>
      </div>
    </>
  );
}

function prettyFound(d: string): string {
  if (!d) return '';
  if (!/^\d{4}-\d{2}-\d{2}/.test(d)) return d;
  return new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

// ---------------------------------------------------------------------------
// Search programme detail
// ---------------------------------------------------------------------------

function ProgrammeDetail({ p }: { p: SearchProgramme }) {
  return (
    <>
      <div className="now-head">
        <div className="now-kicker">
          <span className="eyebrow-num">PROGRAMME</span>
          <span>{p.years}</span>
          <span className={`status-pill ${p.status === 'ongoing' ? 'ongoing' : ''}`}>{p.status === 'ongoing' ? 'Ongoing' : 'Closed'}</span>
        </div>
        <h2>{p.name}</h2>
        <p className="now-detail">{p.summary}</p>
      </div>
      <div className="right-scroll">
        <div className="prog-lead">
          <span>Lead</span>
          <strong>{p.lead}</strong>
        </div>
        <div className="prog-stats-big">
          {p.stats.map((s) => (
            <div key={s.label}><strong>{s.value}</strong><span>{s.label}</span></div>
          ))}
        </div>
        <SectionLabel>Detail</SectionLabel>
        <p className="prog-detail-text">{p.detail}</p>
        <div className="prog-status-line" style={{ borderColor: `${p.accent}44`, color: p.accent }}>
          <span className="pulse-dot" style={{ background: p.accent }} /> {p.statusLabel}
        </div>
        <SectionLabel>Sources</SectionLabel>
        <div className="inline-sources column">
          {p.sources.map((s) => <SourceLink key={s} refId={s} />)}
        </div>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Generic map feature detail
// ---------------------------------------------------------------------------

function MapFeatureDetail({ sel, onClose, onClear }: { sel: MapSelection; onClose?: () => void; onClear?: () => void }) {
  const p = sel.properties ?? {};
  const title =
    p.what ?? p.title ?? p.name ?? p.short ?? (sel.type === 'debris' ? 'Debris find' : 'Mapped feature');
  const subtitle =
    sel.type === 'radar' ? 'Radar site' : sel.type === 'ping' ? 'Acoustic detection, April 2014' : sel.type === 'sea-state' ? 'Sea state on the 7th arc at 00:19 UTC' : sel.type === 'search' ? 'Search footprint' : sel.type === 'excluded' ? 'Examined, not attributed' : 'Map feature';
  const rows: { k: string; v: string }[] = [];
  const add = (k: string, v: any) => { if (v != null && v !== '') rows.push({ k, v: String(v) }); };
  if (sel.type === 'radar') { add('Result', p.result); add('Radar type', p.radar_type); add('Position basis', p.position_basis); add('Method', p.method); }
  if (sel.type === 'ping') { add('Who', p.who); add('When', p.time); add('Duration', p.duration); add('Position basis', p.position_basis); }
  if (sel.type === 'sea-state') { add('Significant wave height', `${p.hs_m} m`); add('Waves', p.waves); add('Wind', p.wind); add('Light', p.light); add('Method', p.method); }
  if (sel.type === 'search') { add('Search', p.search); add('Method', p.method); add('Confidence', p.confidence); add('Area', p.area_km2 ? `${Number(p.area_km2).toLocaleString()} km²` : null); add('Coverage as of', p.coverage_as_of); }
  if (sel.type === 'excluded') { add('Assessment', p.classification); add('Place', p.place); add('Found', p.found); add('Source', p.source); add('Page', p.page); }
  const src = p.source ?? p.traced_from ?? p.derived_from ?? p.notes;
  const url = typeof src === 'string' ? firstUrlInSource(src) : null;
  return (
    <>
      <div className="now-head">
        <div className="now-kicker">
          <span className="eyebrow-num">MAP FEATURE</span>
          <span>{subtitle}</span>
          {onClear && <button className="text-btn" onClick={onClear}>Back to brief</button>}
        </div>
        <h2>{String(title)}</h2>
        {p.detail && <p className="now-detail">{p.detail}</p>}
        {p.note && <p className="correction-note"><Info size={12} /> {p.note}</p>}
      </div>
      <div className="right-scroll">
        <div className="detail-facts">
          {rows.map((r) => (
            <div key={r.k}><span>{r.k}</span><strong>{r.v}</strong></div>
          ))}
          <div><span>Map position</span><strong>{formatCoord(sel.lngLat[1], sel.lngLat[0], 3)}</strong></div>
        </div>
        {p.method && <div className="method-line"><span>Evidence type</span><EvidenceBadge level={p.method === 'traced' || p.method === 'approximate' ? 'traced' : p.method === 'derived' ? 'derived' : p.method === 'official' || p.method === 'published' ? 'official' : p.method === 'model' || p.method === 'observed' || p.method === 'modelled' ? 'modelled' : 'official'} /></div>}
        {src && (
          <div className="raw-source">
            <SectionLabel>Source</SectionLabel>
            <p>{String(src)}</p>
            {url && <a className="source-link" href={url} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /><span>Open source</span></a>}
          </div>
        )}
        {sel.type === 'sea-state' && <div className="inline-sources"><SourceLink refId="ERA5" /><SourceLink refId="OPENMAP" label="Layer processing" /></div>}
        {sel.type === 'radar' && <div className="inline-sources"><SourceLink refId="SIR" label="SIR 2018 · radar sites & tracks" /></div>}
        {sel.type === 'ping' && <div className="inline-sources"><SourceLink refId="ATSB2017" label="ATSB 2017 · acoustic search" /></div>}
        {sel.type === 'search' && <div className="inline-sources"><SourceLink refId="OPENMAP" label="Layer provenance" /><SourceLink refId="GEOSCIENCE" /></div>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export default function RightPanel({
  chapter,
  data,
  time,
  tz,
  state,
  event,
  activeArc,
  selectedHandshake,
  selectedProgramme,
  selectedDebris,
  mapSelection,
  open = true,
  onClose,
  onClearMapSelection,
  onSelectHandshake,
}: RightPanelProps) {
  let body: React.ReactNode;
  let className = `right-panel ${open ? 'open' : ''}`;
  if (mapSelection) body = <MapFeatureDetail sel={mapSelection} onClear={onClearMapSelection} onClose={onClose} />;
  else if (chapter === 'debris' && selectedDebris) { body = <DebrisDetail item={selectedDebris} data={data} onClose={onClose} />; className += ' debris-mode'; }
  else if (chapter === 'search' && selectedProgramme) { body = <ProgrammeDetail p={selectedProgramme} />; }
  else if (chapter === 'signals' && selectedHandshake != null) { body = <HandshakeDetail data={data} arc={selectedHandshake} tz={tz} state={state} time={time} onSelectHandshake={onSelectHandshake} />; className += ' signal-mode'; }
  else if ((chapter === 'flight' || chapter === 'signals') && event) { body = <NowPanel data={data} time={time} tz={tz} state={state} event={event} activeArc={activeArc} />; }
  else body = <div className="empty-panel"><Info size={18} /><p>Select an item to see its evidence.</p></div>;

  return (
    <aside className={className} aria-label="Detail panel">
      {onClose && (
        <button className="panel-close" onClick={onClose} aria-label="Close detail panel" title="Close panel">
          <X size={16} />
        </button>
      )}
      {body}
    </aside>
  );
}
