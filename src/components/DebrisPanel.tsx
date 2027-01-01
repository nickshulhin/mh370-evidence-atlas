import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, MapPinOff, Waves, Wind, Info } from 'lucide-react';
import type { DebrisItem } from '../types';
import type { AtlasData } from '../lib/data';
import { CHAPTER_BY_ID } from '../data/chapters';
import { SourceLink, TierBadge } from './ui';

interface DebrisPanelProps {
  data: AtlasData;
  selectedDebrisId: string | null;
  onSelectDebris: (item: DebrisItem) => void;
}

const TIERS = ['all', 'confirmed', 'almost certain', 'highly likely', 'likely'] as const;
const TIER_COLOR: Record<string, string> = {
  confirmed: '#ffb454',
  'almost certain': '#ffd166',
  'highly likely': '#8fe3c0',
  likely: '#9cc7ff',
};

function prettyDate(d: string): string {
  if (!d || !/^\d{4}-\d{2}-\d{2}/.test(d)) return d;
  const dt = new Date(d + 'T00:00:00Z');
  return dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export default function DebrisPanel({ data, selectedDebrisId, onSelectDebris }: DebrisPanelProps) {
  const meta = CHAPTER_BY_ID.debris;
  const [tier, setTier] = useState<(typeof TIERS)[number]>('all');
  const [excludedOpen, setExcludedOpen] = useState(false);
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  const items = data.debrisItems;
  const located = items.filter((d) => d.lat != null).length;
  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const it of items) c[it.tier] = (c[it.tier] ?? 0) + 1;
    return c;
  }, [items]);
  const filtered = tier === 'all' ? items : items.filter((d) => d.tier === tier);
  const excluded = data.excludedItems;
  const excludedCounts = useMemo(() => {
    const n = excluded.filter((e) => e.cat === 'not identifiable').length;
    const r = excluded.filter((e) => e.cat === 'ruled out').length;
    return { n, r };
  }, [excluded]);

  const bands = data.driftBuoys?.bands ?? {};
  const bestLat = data.driftBuoys?.best_lat;

  const prevSelectedRef = useRef(selectedDebrisId);
  useEffect(() => {
    if (prevSelectedRef.current === selectedDebrisId) return;
    prevSelectedRef.current = selectedDebrisId;
    const el = selectedRef.current;
    const cont = el?.closest('.panel-scroll') as HTMLElement | null;
    if (!el || !cont) return;
    const r = el.getBoundingClientRect();
    const c = cont.getBoundingClientRect();
    if (r.top < c.top + 8 || r.bottom > c.bottom - 8) {
      cont.scrollTo({ top: cont.scrollTop + (r.top - c.top) - 110, behavior: 'smooth' });
    }
  }, [selectedDebrisId]);

  return (
    <div className="panel-inner">
      <div className="panel-scroll">
        <div className="chapter-head">
          <div className="eyebrow">
            <span className="eyebrow-num">{meta.number}</span>
            {meta.eyebrow}
          </div>
          <h1>{meta.title}</h1>
          <p className="chapter-blurb">{meta.blurb}</p>
          <div className="head-stats">
            <div><strong>21</strong><span>pieces assessed</span></div>
            <div><strong>3</strong><span>conclusively confirmed</span></div>
            <div><strong>19</strong><span>with a mapped find spot</span></div>
          </div>
        </div>

        <div className="howto">
          <Waves size={13} />
          <span>{meta.howTo}</span>
        </div>

        <div className="debris-disclaimer">
          <Info size={13} />
          <span>Find positions are approximate: the investigation publishes place names, not GPS coordinates. Numbers 01–21 are this atlas’s index, not the investigation’s item numbers. Select any piece for its location basis and source.</span>
        </div>

        <div className="filter-row" role="group" aria-label="Filter debris by assessment tier">
          {TIERS.map((t) => (
            <button key={t} className={`filter-chip ${tier === t ? 'active' : ''}`} onClick={() => setTier(t)}>
              {t === 'all' ? 'All' : t} <span>{counts[t] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="debris-list">
          {filtered.map((d) => {
            const active = d.id === selectedDebrisId;
            const color = TIER_COLOR[d.tier] ?? '#9fb0bd';
            return (
              <button
                key={d.id}
                ref={active ? selectedRef : undefined}
                className={`debris-row ${active ? 'active' : ''}`}
                onClick={() => onSelectDebris(d)}
              >
                <span className="debris-num" style={{ background: `${color}1c`, color, borderColor: `${color}66` }}>{d.num}</span>
                <span className="debris-row-body">
                  <span className="debris-row-top">
                    <span className="debris-tier" style={{ color }}>{d.tier}</span>
                    <span className="debris-date">{prettyDate(d.found)}</span>
                  </span>
                  <span className="debris-name">{d.item}</span>
                  <span className="debris-place">{d.lat == null ? <MapPinOff size={11} /> : null}{d.place}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="section-title-row">
          <span>Drift evidence · where could they have started?</span>
        </div>
        <div className="drift-card card">
          <div className="card-kicker"><Wind size={13} /> Latitude along the 7th arc · 20°S → 40°S</div>
          <div className="drift-track">
            <div className="drift-axis">
              {[20, 25, 30, 35, 40].map((l) => (
                <span key={l} style={{ left: `${((l - 20) / 20) * 100}%` }}>{l}°S</span>
              ))}
            </div>
            <div className="drift-row">
              <span className="drift-label">CSIRO 2017 <em>official</em></span>
              <div className="drift-bar-area">
                <span className="drift-range" style={{ left: '75.5%', width: '5%', background: '#84e39b' }} />
                <span className="drift-pin" style={{ left: '78%', background: '#84e39b' }} title="CSIRO most likely impact location: 35.6°S 92.8°E" />
              </div>
              <b>35.6°S</b>
            </div>
            <div className="drift-row">
              <span className="drift-label">Open model <em>finds only</em></span>
              <div className="drift-bar-area">
                <span className="drift-range" style={{ left: '28.75%', width: '23.75%', background: '#b39bff' }} />
                <span className="drift-pin" style={{ left: '32.5%', background: '#b39bff' }} title="Open drift model (OSCAR + MERRA-2): best fit 26.5°S, 68% range 25.75–30.5°S" />
              </div>
              <b>≈26.5°S</b>
            </div>
            <div className="drift-row">
              <span className="drift-label">Real buoy test <em>NOAA GDP</em></span>
              <div className="drift-bar-area">
                <span className="drift-range" style={{ left: '7.5%', width: '15%', background: '#5cd7ff' }} />
                <span className="drift-pin" style={{ left: '15%', background: '#5cd7ff' }} title="Undrogued real-buoy transition test: best fit 23°S, 68% interval 21.5–24.5°S" />
              </div>
              <b>≈{Math.abs(bestLat ?? -23)}°S</b>
            </div>
          </div>
          <p>
            The recovered pieces prove the aircraft reached the Indian Ocean, but drift studies disagree on where along the arc the debris started. CSIRO’s official study — which includes measured flaperon drift, satellite imagery and the 2014 surface search — favours <strong>35.6°S, 92.8°E</strong>. An open model driven only by the 19 finds, and a separate test using the tracks of real drifting buoys, both pull much further north.
          </p>
          <div className="buoy-bands">
            {Object.entries(bands).map(([label, share]) => (
              <div key={label} className="buoy-band">
                <span className="buoy-band-label">{label}</span>
                <span className="buoy-band-bar"><i style={{ width: `${Math.max(1, Number(share) * 100)}%` }} /></span>
                <span className="buoy-band-val">{(Number(share) * 100).toFixed(1)}%</span>
              </div>
            ))}
            <span className="tiny-note">Share of weight from the undrogued-buoy transition test (3,984 buoys, 1979–2023). This is evidence about how the ocean moves things — not a search result.</span>
          </div>
          <div className="currents-legend">
            <div className="currents-legend-head"><Waves size={12} /> Surface currents · 8 Mar 2014, 12:00 UTC</div>
            <div className="currents-scale">
              <span><i className="arrow ar1" /> 0.1 m/s</span>
              <span><i className="arrow ar2" /> 0.4 m/s</span>
              <span><i className="arrow ar3" /> 0.8 m/s</span>
              <span><i className="arrow ar4" /> 1.1+ m/s</span>
            </div>
            <p className="tiny-note">Green-cyan arrows on the map are HYCOM + NCODA surface currents at 0 m (model reanalysis, sampled every ~1.2°). They point in the direction the water moves; size and colour scale with speed. They are not drifter tracks and not the drift model’s trajectories.</p>
          </div>
          <div className="inline-sources">
            <SourceLink refId="CSIRO2017" />
            <SourceLink refId="OPENMAP" />
            <SourceLink refId="ATSB2017" />
          </div>
        </div>

        <div className="excluded-box">
          <button className="excluded-toggle" onClick={() => setExcludedOpen((v) => !v)}>
            <span>Examined but not attributed · {excluded.length} items</span>
            {excludedOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
          {excludedOpen && (
            <div className="excluded-list">
              <p className="tiny-note">
                {excludedCounts.n} pieces could not be identified as aircraft parts and {excludedCounts.r} were ruled out. They are listed in the official debris record for completeness and should not be read as MH370 evidence.
              </p>
              {excluded.map((e) => (
                <div key={e.id} className={`excluded-row cat-${e.cat.replace(' ', '-')}`}>
                  <span className="excluded-dot" />
                  <span>
                    <b>{e.what.replace(/^Not identifiable: /, '').replace(/^Ruled out: /, '')}</b>
                    <em>{e.cat} · {e.place}{e.found ? ` · ${e.found}` : ''}</em>
                  </span>
                </div>
              ))}
              <div className="inline-sources">
                <SourceLink refId="SIR" label="SIR 2018 · debris assessment" />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="panel-foot">
        <span className="pulse-dot violet" />
        Marker colour = assessment tier · numbers are atlas index
      </div>
    </div>
  );
}

export { TierBadge };
