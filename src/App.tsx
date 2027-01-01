import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ListTree, PanelRightOpen } from 'lucide-react';
import TopBar from './components/TopBar';
import MapView, { type MapSelection, type ViewRequest } from './components/MapView';
import PlaybackDock from './components/PlaybackDock';
import FlightPanel from './components/FlightPanel';
import SignalsPanel from './components/SignalsPanel';
import SearchPanel from './components/SearchPanel';
import DebrisPanel from './components/DebrisPanel';
import RightPanel from './components/RightPanel';
import LayersPopover from './components/LayersPopover';
import SourcesDrawer from './components/SourcesDrawer';
import MethodModal from './components/MethodModal';
import AircraftDossier from './components/AircraftDossier';
import ChronologyPage from './components/ChronologyPage';
import CrashPanel from './components/CrashPanel';
import CrashDetail from './components/CrashDetail';
import { loadAtlasData, type AtlasData } from './lib/data';
import {
  CHAPTER_DEFAULT_LAYERS,
  PROGRAMME_BY_ID,
  SEARCH_PROGRAMMES,
  type ChapterMeta,
} from './data/chapters';
import { CHAPTER_BY_ID } from './data/chapters';
import type { BasemapId, ChapterId, ChronologyItem, DebrisItem, SearchProgramme, TimeZoneMode } from './types';
import {
  activeArcAt,
  eventById,
  getAircraftState,
  nearestEvent,
  type TimelineEvent,
} from './lib/state';
import {
  FLIGHT_END,
  FLIGHT_START,
  LAST_RADAR,
  fmtClock,
  parseUtc,
} from './lib/time';

const FLIGHT_BOUNDS: [[number, number], [number, number]] = [[94.7, 1.2], [105.6, 8.8]];
const SIGNALS_BOUNDS: [[number, number], [number, number]] = [[62, -42], [107, 4.5]];
const SEARCH_BOUNDS: [[number, number], [number, number]] = [[82, -41], [100.5, -27.5]];
const DEBRIS_BOUNDS: [[number, number], [number, number]] = [[31, -40.5], [104, 2.5]];
const CRASH_BOUNDS: [[number, number], [number, number]] = [[89.8, -37.0], [97.0, -31.8]];
const ARC7_T = parseUtc('2014-03-08T00:19:29Z');

function useIsMobile() {
  const [mobile, setMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 1180 : false));
  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth <= 1180);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return mobile;
}

export default function App() {
  const [data, setData] = useState<AtlasData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chapter, setChapter] = useState<ChapterId>('flight');
  const [tz, setTz] = useState<TimeZoneMode>('UTC');
  const [time, setTime] = useState<number>(parseUtc('2014-03-07T16:42:00Z'));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(300);
  const [eventPinnedId, setEventPinnedId] = useState<string | null>('E03');
  const [selectedHandshake, setSelectedHandshake] = useState<number | null>(null);
  const [selectedProgrammeId, setSelectedProgrammeId] = useState<string>('underwater');
  const [expandedProgrammeId, setExpandedProgrammeId] = useState<string | null>(null);
  const [selectedDebrisId, setSelectedDebrisId] = useState<string | null>('debris-01');
  const [selectedCrashSiteId, setSelectedCrashSiteId] = useState<string>('gap-central');
  const [mapSelection, setMapSelection] = useState<MapSelection | null>(null);
  const [layers, setLayers] = useState<Record<string, boolean>>({ ...CHAPTER_DEFAULT_LAYERS.flight });
  const [basemap, setBasemap] = useState<BasemapId>('satellite');
  const [layersOpen, setLayersOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [methodOpen, setMethodOpen] = useState(false);
  const [viewRequest, setViewRequest] = useState<ViewRequest | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [mobileSheet, setMobileSheet] = useState<'left' | 'right' | null>(null);
  const isMobile = useIsMobile();
  const viewKeyRef = useRef(0);
  const userMovedRef = useRef(false);
  const prevArcRef = useRef<number | null>(null);

  // ---- load data -------------------------------------------------------------
  useEffect(() => {
    let alive = true;
    loadAtlasData()
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setError(e instanceof Error ? e.message : String(e)); });
    return () => { alive = false; };
  }, []);

  const requestView = useCallback((req: Omit<ViewRequest, 'key'>) => {
    viewKeyRef.current += 1;
    setViewRequest({ ...req, key: viewKeyRef.current });
  }, []);

  // Initial camera once data is ready
  useEffect(() => {
    if (data) requestView({ type: 'bounds', bounds: FLIGHT_BOUNDS, maxZoom: 7.2 });
  }, [data, requestView]);

  // ---- playback loop ---------------------------------------------------------
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTime((prev) => Math.min(FLIGHT_END, prev + dt * speed * 1000));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed]);

  useEffect(() => {
    if (time >= FLIGHT_END && playing) setPlaying(false);
  }, [time, playing]);

  // When playback / scrubbing moves time, unpin any manually selected event.
  const setTimeFree = useCallback((t: number) => {
    setTime(Math.max(FLIGHT_START, Math.min(FLIGHT_END, t)));
    setEventPinnedId(null);
    setPlaying(false);
  }, []);

  // Keep selected handshake in sync with playback while in Signals
  const activeArc = useMemo(() => (data ? activeArcAt(time, data.flight) : null), [data, time]);
  useEffect(() => {
    if (chapter === 'signals' && activeArc != null) setSelectedHandshake(activeArc);
  }, [chapter, activeArc]);

  // Auto-frame the Indian Ocean when playback crosses into the satellite phase in Flight
  useEffect(() => {
    if (chapter !== 'flight' || activeArc == null) {
      if (activeArc == null) prevArcRef.current = null;
      return;
    }
    if (prevArcRef.current == null && activeArc === 1 && !userMovedRef.current) {
      requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.0 });
    }
    prevArcRef.current = activeArc;
  }, [activeArc, chapter, requestView]);

  // ---- keyboard shortcuts ------------------------------------------------------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (chapter !== 'flight' && chapter !== 'signals') return;
      if (e.code === 'Space') {
        if (t && (t.tagName === 'BUTTON' || t.tagName === 'A')) return;
        e.preventDefault();
        setPlaying((p) => !p);
        setEventPinnedId(null);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        goAdjacent(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        goAdjacent(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter, data, time, eventPinnedId]);

  // ---- derived values ----------------------------------------------------------
  const state = useMemo(() => (data ? getAircraftState(time, data.flight) : null), [data, time]);
  const currentEvent: TimelineEvent | null = useMemo(() => {
    if (!data) return null;
    if (eventPinnedId) {
      const pinned = eventById(data.flight, eventPinnedId);
      if (pinned) return pinned;
    }
    if (time < data.flight.events[0].t) return null;
    return nearestEvent(time, data.flight);
  }, [data, eventPinnedId, time]);

  const selectedProgramme: SearchProgramme | null = PROGRAMME_BY_ID[selectedProgrammeId] ?? null;
  const selectedDebris: DebrisItem | null = data?.debrisItems.find((d) => d.id === selectedDebrisId) ?? data?.debrisItems[0] ?? null;

  const leftVisible = isMobile ? mobileSheet === 'left' : leftOpen;
  const rightVisible = isMobile ? mobileSheet === 'right' : rightOpen;
  const showMap = chapter !== 'aircraft' && chapter !== 'chronology';
  const showDock = chapter === 'flight' || chapter === 'signals';

  function openDetailSheet() {
    if (isMobile) setMobileSheet('right');
    else setRightOpen(true);
  }

  // ---- event navigation ----------------------------------------------------------
  function goAdjacent(dir: -1 | 1) {
    if (!data) return;
    const events = data.flight.events;
    let idx: number;
    if (eventPinnedId) idx = events.findIndex((e) => e.id === eventPinnedId);
    else {
      const cur = nearestEvent(time, data.flight);
      idx = events.findIndex((e) => e.id === cur.id);
    }
    const next = events[Math.max(0, Math.min(events.length - 1, idx + dir))];
    if (next) handleSelectEvent(next, false);
  }

  function handleSelectEvent(ev: TimelineEvent, fromUser = true) {
    if (!data) return;
    setPlaying(false);
    setEventPinnedId(ev.id);
    setTime(ev.t);
    setMapSelection(null);
    if (chapter === 'signals') setSelectedHandshake(activeArcAt(ev.t, data.flight));
    else setSelectedHandshake(null);
    openDetailSheet();
    if (fromUser) {
      userMovedRef.current = true;
      if (ev.lat != null && ev.lon != null) {
        const zoom = ev.id === 'E03' ? 7.0 : ev.id === 'E32' ? 6.5 : 6.8;
        requestView({ type: 'center', center: [ev.lon, ev.lat], zoom });
      } else if (ev.phase === 'satellite' || ev.id.startsWith('E4')) {
        requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.0 });
      }
    }
  }

  // ---- chapter navigation ----------------------------------------------------------
  function handleChapter(id: ChapterId) {
    if (!data) { setChapter(id); return; }
    setChapter(id);
    setPlaying(false);
    setLayersOpen(false);
    setMapSelection(null);
    setEventPinnedId(null);
    userMovedRef.current = false;
    setLayers({ ...CHAPTER_DEFAULT_LAYERS[id] });
    if (isMobile) setMobileSheet(id === 'aircraft' || id === 'chronology' ? null : 'left');
    else {
      setLeftOpen(id !== 'aircraft' && id !== 'chronology');
      setRightOpen(id !== 'aircraft' && id !== 'chronology');
    }
    switch (id) {
      case 'flight':
        if (time >= LAST_RADAR) {
          // When returning after radar loss, show the whole arc phase.
          requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.0 });
        } else {
          requestView({ type: 'bounds', bounds: FLIGHT_BOUNDS, maxZoom: 7.2 });
        }
        break;
      case 'signals':
        setTime(ARC7_T);
        setSelectedHandshake(7);
        requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.2 });
        break;
      case 'search': {
        const prog = PROGRAMME_BY_ID[selectedProgrammeId] ?? SEARCH_PROGRAMMES[2];
        selectProgramme(prog, false);
        requestView({ type: 'bounds', bounds: prog.focus, maxZoom: 7.2 });
        if (isMobile) setMobileSheet('left');
        break;
      }
      case 'debris':
        requestView({ type: 'bounds', bounds: DEBRIS_BOUNDS, maxZoom: 4.0 });
        break;
      case 'crash':
        setSelectedCrashSiteId('gap-central');
        requestView({ type: 'bounds', bounds: CRASH_BOUNDS, maxZoom: 7.1 });
        break;
      default:
        break;
    }
  }


  // ---- search programme selection -----------------------------------------------------
  function selectProgramme(p: SearchProgramme, moveCam = true) {
    setSelectedProgrammeId(p.id);
    setMapSelection(null);
    setLayers((prev) => ({
      ...prev,
      'search-atsb': p.id === 'underwater',
      'search-oi2018': p.id === 'oi2018',
      'search-oi2025': p.id === 'oi2025',
      pings: p.id === 'acoustic',
      estimates: ['underwater', 'oi2018', 'oi2025'].includes(p.id),
      band: ['underwater', 'oi2018', 'oi2025'].includes(p.id),
      arc7: p.id !== 'surface',
      'handshake-arcs': false,
      inmarsat: false,
      'sea-state': false,
      cloud: false,
      currents: false,
      track: p.id === 'surface',
      'planned-route': p.id === 'surface',
      waypoints: p.id === 'surface',
    }));
    if (moveCam) {
      userMovedRef.current = true;
      requestView({ type: 'bounds', bounds: p.focus, maxZoom: 7.2 });
    }
    openDetailSheet();
  }

  // ---- debris selection ----------------------------------------------------------------
  function selectDebris(item: DebrisItem, moveCam = true) {
    setSelectedDebrisId(item.id);
    setMapSelection(null);
    if (item.lon != null && item.lat != null && moveCam) {
      userMovedRef.current = true;
      requestView({ type: 'center', center: [item.lon, item.lat], zoom: 5.2 });
    }
    openDetailSheet();
  }

  // ---- crash candidate selection ---------------------------------------------------------
  const CRASH_ZOOM: Record<string, number> = {
    'gap-central': 10.2,
    'gap-west': 10.2,
    'gap-east': 10.2,
    'csiro-best': 8.8,
    'csiro-west-a': 9.6,
    'csiro-west-b': 9.6,
    'ulich-ellipse': 8.2,
    'nesterov-28-30': 6.8,
    'gap-south': 8.4,
    'blelly-35-7': 9.0,
    'hardy-39-4': 9.0,
  };

  function selectCrashSite(id: string, moveCam = true) {
    if (!data) return;
    const site = data.crashData.sites.find((x: any) => x.id === id);
    if (!site) return;
    setSelectedCrashSiteId(id);
    setMapSelection(null);
    openDetailSheet();
    if (!moveCam) return;
    userMovedRef.current = true;
    requestView({ type: 'center', center: site.metrics.center, zoom: CRASH_ZOOM[id] ?? 8.6 });
  }

  // ---- map feature selection -------------------------------------------------------------
  function handleMapSelect(sel: MapSelection) {
    if (sel.type === 'crash-site') {
      selectCrashSite(String(sel.properties.id), false);
      return;
    }
    if (sel.type === 'debris') {
      const id = sel.properties.ids?.[0];
      const item = data?.debrisItems.find((d) => d.id === id);
      if (item) { setSelectedDebrisId(item.id); setMapSelection(null); openDetailSheet(); }
      return;
    }
    setMapSelection(sel);
    openDetailSheet();
  }

  // ---- chronology navigation ---------------------------------------------------------------
  function handleOpenChronology(item: ChronologyItem) {
    if (!data) return;
    const targetChapter: ChapterId = item.chapter ?? 'flight';
    setChapter(targetChapter);
    setPlaying(false);
    setLayersOpen(false);
    setMapSelection(null);
    setEventPinnedId(null);
    userMovedRef.current = false;
    setLayers({ ...CHAPTER_DEFAULT_LAYERS[targetChapter] });
    if (isMobile) setMobileSheet(item.location ? 'right' : 'left');
    else { setLeftOpen(true); setRightOpen(true); }
    if (targetChapter === 'flight') {
      if (item.eventId) {
        const ev = eventById(data.flight, item.eventId);
        if (ev) {
          setTime(ev.t);
          setEventPinnedId(ev.id);
        }
      } else if (item.date.startsWith('2014-03-07')) {
        const t = parseUtc(item.date);
        setTime(t);
        setEventPinnedId(null);
      }
      if (item.location) requestView({ type: 'center', center: item.location, zoom: item.zoom ?? 6.5 });
      else requestView({ type: 'bounds', bounds: FLIGHT_BOUNDS, maxZoom: 7.2 });
    } else if (targetChapter === 'signals') {
      setTime(ARC7_T);
      setSelectedHandshake(7);
      requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.2 });
    } else if (targetChapter === 'search') {
      if (item.date >= '2018-01-01' && item.date < '2019-01-01') selectProgramme(PROGRAMME_BY_ID.oi2018, false);
      else if (item.date >= '2024-01-01') selectProgramme(PROGRAMME_BY_ID.oi2025, false);
      else selectProgramme(PROGRAMME_BY_ID.underwater, false);
      if (item.location) requestView({ type: 'center', center: item.location, zoom: item.zoom ?? 5.2 });
      else requestView({ type: 'bounds', bounds: SEARCH_BOUNDS, maxZoom: 6.0 });
    } else if (targetChapter === 'debris') {
      const debrisItem = data.debrisItems.find((d) => d.id === 'debris-01') ?? data.debrisItems[0];
      setSelectedDebrisId(debrisItem?.id ?? null);
      if (item.location) requestView({ type: 'center', center: item.location, zoom: item.zoom ?? 5.2 });
      else requestView({ type: 'bounds', bounds: DEBRIS_BOUNDS, maxZoom: 4.0 });
    }
  }

  // ---- layer toggles -------------------------------------------------------------------------
  function toggleLayer(id: string) {
    setLayers((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function recentre() {
    if (!data) return;
    userMovedRef.current = false;
    if (chapter === 'flight') requestView({ type: 'bounds', bounds: activeArc != null ? SIGNALS_BOUNDS : FLIGHT_BOUNDS, maxZoom: 4.2 });
    else if (chapter === 'signals') requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.2 });
    else if (chapter === 'search') requestView({ type: 'bounds', bounds: selectedProgramme?.focus ?? SEARCH_BOUNDS, maxZoom: 7.2 });
    else if (chapter === 'debris') requestView({ type: 'bounds', bounds: DEBRIS_BOUNDS, maxZoom: 4.0 });
    else if (chapter === 'crash') requestView({ type: 'bounds', bounds: CRASH_BOUNDS, maxZoom: 7.1 });
  }

  // ---- render ---------------------------------------------------------------------------------
  if (error) {
    return (
      <div className="loading-screen error-screen">
        <div className="loading-mark">!</div>
        <h1>Could not load the evidence files</h1>
        <p>{error}</p>
        <button className="primary-btn" onClick={() => window.location.reload()}>Try again</button>
      </div>
    );
  }

  if (!data || !state) {
    return (
      <div className="loading-screen">
        <div className="loading-radar">
          <span className="ring r1" /><span className="ring r2" /><span className="ring r3" />
          <span className="sweep" /><span className="core" />
        </div>
        <div className="eyebrow">MH370 · Evidence Atlas</div>
        <h1>Reconstructing seven hours of evidence</h1>
        <p>Loading recorded radar fixes, ACARS samples, Inmarsat handshake geometry, search coverage, debris records and reanalysis fields…</p>
        <div className="loading-bar"><i /></div>
      </div>
    );
  }

  const meta: ChapterMeta = CHAPTER_BY_ID[chapter];
  const panelScrollKey = `${chapter}-${isMobile ? 'm' : 'd'}`;

  return (
    <div className={`app chapter-${chapter} ${playing ? 'is-playing' : ''}`}>
      <TopBar
        chapter={chapter}
        onChapter={handleChapter}
        tz={tz}
        onTz={setTz}
        onLayers={() => setLayersOpen((v) => !v)}
        layersOpen={layersOpen}
        onSources={() => setSourcesOpen(true)}
        onMethod={() => setMethodOpen(true)}
      />

      {showMap && (
        <main className="map-stage">
          <MapView
            data={data}
            chapter={chapter}
            time={time}
            layers={layers}
            basemap={basemap}
            selectedDebrisId={selectedDebrisId}
            selectedCrashSiteId={selectedCrashSiteId}
            viewRequest={viewRequest}
            onMapSelect={handleMapSelect}
            onUserInteract={() => { userMovedRef.current = true; }}
          />
          <div className="map-vignette" aria-hidden="true" />
        </main>
      )}

      {showMap && (
        <>
          {/* ---------- Left chapter panel ---------- */}
          <aside className={`left-panel ${leftVisible ? 'open' : ''}`} aria-label={`${meta.label} chapter panel`}>
            {isMobile && (
              <button className="panel-close left" onClick={() => setMobileSheet(null)} aria-label="Close timeline panel">
                <ChevronLeft size={18} />
              </button>
            )}
            {!isMobile && (
              <button className="panel-close left desktop" onClick={() => setLeftOpen(false)} aria-label="Collapse timeline panel" title="Collapse panel">
                <ChevronLeft size={16} />
              </button>
            )}
            {chapter === 'flight' && (
              <FlightPanel
                key={panelScrollKey}
                model={data.flight}
                time={time}
                selectedEventId={currentEvent?.id ?? null}
                onSelectEvent={handleSelectEvent}
                tz={tz}
              />
            )}
            {chapter === 'signals' && (
              <SignalsPanel
                key={panelScrollKey}
                model={data.flight}
                time={time}
                selectedArc={selectedHandshake}
                onSelectArc={(arc, t) => {
                  setTimeFree(t);
                  setSelectedHandshake(arc);
                  userMovedRef.current = true;
                  openDetailSheet();
                  requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.2 });
                }}
                onTime={(t) => { setTimeFree(t); setSelectedHandshake(null); if (!isMobile) setRightOpen(true); }}
                tz={tz}
              />
            )}
            {chapter === 'search' && (
              <SearchPanel
                key={panelScrollKey}
                selectedId={selectedProgrammeId}
                onSelect={(p) => selectProgramme(p)}
                expandedId={expandedProgrammeId}
                onExpand={setExpandedProgrammeId}
              />
            )}
            {chapter === 'debris' && (
              <DebrisPanel
                key={panelScrollKey}
                data={data}
                selectedDebrisId={selectedDebrisId}
                onSelectDebris={(item) => selectDebris(item)}
              />
            )}
            {chapter === 'crash' && (
              <CrashPanel
                key={panelScrollKey}
                data={data}
                selectedId={selectedCrashSiteId}
                onSelect={(id) => selectCrashSite(id)}
              />
            )}
          </aside>

          {/* ---------- Right detail panel ---------- */}
          {chapter === 'crash' && !mapSelection ? (
            <aside className={`right-panel crash-detail-panel ${rightVisible ? 'open' : ''}`} aria-label="Candidate crash-site detail">
              <button className="panel-close" onClick={isMobile ? () => setMobileSheet(null) : () => setRightOpen(false)} aria-label="Close detail panel" title="Close panel">
                <span aria-hidden="true">×</span>
              </button>
              <CrashDetail data={data} selectedId={selectedCrashSiteId} />
            </aside>
          ) : (
          <RightPanel
            chapter={chapter}
            data={data}
            time={time}
            tz={tz}
            state={state}
            event={currentEvent}
            activeArc={activeArc}
            selectedHandshake={selectedHandshake}
            selectedProgramme={selectedProgramme}
            selectedDebris={selectedDebris}
            mapSelection={mapSelection}
            open={rightVisible}
            onClose={isMobile ? () => setMobileSheet(null) : () => setRightOpen(false)}
            onClearMapSelection={() => setMapSelection(null)}
            onSelectHandshake={(arc) => {
              const h = data.flight.handshakeMeta.find((x) => x.arc === arc);
              if (h) {
                setTimeFree(h.t);
                setSelectedHandshake(arc);
                userMovedRef.current = true;
                requestView({ type: 'bounds', bounds: SIGNALS_BOUNDS, maxZoom: 4.2 });
              }
            }}
          />
          )}

          {/* closed desktop panels – reopen pills */}
          {!isMobile && !leftOpen && (
            <button className="reopen-pill left" onClick={() => setLeftOpen(true)} title="Show chapter panel">
              <ListTree size={15} /> {meta.label}
            </button>
          )}
          {!isMobile && !rightOpen && (
            <button className="reopen-pill right" onClick={() => setRightOpen(true)} title="Show detail panel">
              <PanelRightOpen size={15} /> {chapter === 'crash' ? 'Detail' : 'Brief'}
            </button>
          )}

          {/* mobile: buttons to open sheets */}
          {isMobile && (
            <div className="mobile-bar">
              <button className={`mobile-sheet-btn ${mobileSheet === 'left' ? 'active' : ''}`} onClick={() => setMobileSheet('left')}>
                <ListTree size={15} /> {chapter === 'flight' ? 'Timeline' : chapter === 'signals' ? 'Signals' : chapter === 'search' ? 'Programmes' : chapter === 'crash' ? 'Candidates' : 'Debris'}
              </button>
              <button className={`mobile-sheet-btn ${mobileSheet === 'right' ? 'active' : ''}`} onClick={() => setMobileSheet('right')}>
                <PanelRightOpen size={15} /> {chapter === 'crash' ? 'Detail' : 'Brief'}
              </button>
            </div>
          )}
          {isMobile && mobileSheet && <div className="sheet-scrim" onClick={() => setMobileSheet(null)} />}

          {showDock && (
            <PlaybackDock
              time={time}
              onTime={(t) => { setTimeFree(t); setMobileSheet(null); }}
              playing={playing}
              onPlaying={(p) => {
                setEventPinnedId(null);
                if (p && time >= FLIGHT_END - 1500) setTime(FLIGHT_START);
                setPlaying(p);
              }}
              speed={speed}
              onSpeed={setSpeed}
              tz={tz}
              model={data.flight}
              event={currentEvent}
              activeArc={activeArc}
              onPrev={() => goAdjacent(-1)}
              onNext={() => goAdjacent(1)}
              onHome={recentre}
            />
          )}
        </>
      )}

      {chapter === 'aircraft' && (
        <div className="fullpage-shell">
          <AircraftDossier airplane={data.airplane} />
        </div>
      )}
      {chapter === 'chronology' && (
        <div className="fullpage-shell chronology-shell">
          <ChronologyPage onOpenItem={handleOpenChronology} />
        </div>
      )}

      <LayersPopover
        open={layersOpen && showMap}
        chapter={chapter}
        layers={layers}
        onToggle={toggleLayer}
        basemap={basemap}
        onBasemap={setBasemap}
        onReset={(defaults) => setLayers({ ...defaults })}
        onClose={() => setLayersOpen(false)}
      />
      <SourcesDrawer open={sourcesOpen} onClose={() => setSourcesOpen(false)} />
      <MethodModal open={methodOpen} onClose={() => setMethodOpen(false)} />
    </div>
  );
}
