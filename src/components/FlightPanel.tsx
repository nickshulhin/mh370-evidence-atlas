import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, MapPin } from 'lucide-react';
import type { TimeZoneMode } from '../types';
import { CHAPTER_BY_ID } from '../data/chapters';
import { fmtClock } from '../lib/time';
import {
  PHASE_META,
  type EventKind,
  type FlightModel,
  type FlightPhase,
  type TimelineEvent,
} from '../lib/state';

interface FlightPanelProps {
  model: FlightModel;
  time: number;
  selectedEventId: string | null;
  onSelectEvent: (ev: TimelineEvent) => void;
  tz: TimeZoneMode;
}

const KIND_LABEL: Record<string, string> = {
  all: 'All',
  radio: 'Radio / ATC',
  radar: 'Radar',
  satcom: 'SATCOM',
  acars: 'ACARS',
  phone: 'Phone',
  other: 'Other',
};

const KIND_COLOR: Record<string, string> = {
  radio: '#ffb454',
  atc: '#ffb454',
  radar: '#ff8a3d',
  satcom: '#5cd7ff',
  acars: '#84e39b',
  phone: '#ff7ea2',
  other: '#b39bff',
  unverified: '#ff5d6c',
};

const PHASE_ORDER: FlightPhase[] = ['preflight', 'departure', 'planned', 'turnback', 'satellite'];

export default function FlightPanel({ model, time, selectedEventId, onSelectEvent, tz }: FlightPanelProps) {
  const meta = CHAPTER_BY_ID.flight;
  const [filter, setFilter] = useState<'all' | 'radio' | 'radar' | 'satcom' | 'acars' | 'other'>('all');
  const listRef = useRef<HTMLDivElement>(null);
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: model.events.length };
    for (const e of model.events) {
      const key =
        e.kind === 'acars' ? 'acars' : e.kind === 'satcom' ? 'satcom' : e.kind === 'radar' ? 'radar' : e.kind === 'radio' || e.kind === 'atc' ? 'radio' : 'other';
      c[key] = (c[key] ?? 0) + 1;
    }
    return c;
  }, [model]);

  const filtered = useMemo(() => {
    if (filter === 'all') return model.events;
    return model.events.filter((e) => {
      const key = e.kind === 'acars' ? 'acars' : e.kind === 'satcom' ? 'satcom' : e.kind === 'radar' ? 'radar' : e.kind === 'radio' || e.kind === 'atc' ? 'radio' : 'other';
      return key === filter;
    });
  }, [filter, model]);

  const grouped = useMemo(() => {
    const map = new Map<FlightPhase, TimelineEvent[]>();
    for (const p of PHASE_ORDER) map.set(p, []);
    for (const e of filtered) map.get(e.phase)!.push(e);
    return PHASE_ORDER.map((p) => ({ phase: p, events: map.get(p)! })).filter((g) => g.events.length);
  }, [filtered]);

  const prevSelectedRef = useRef(selectedEventId);
  useEffect(() => {
    const el = selectedRef.current;
    const cont = listRef.current;
    if (prevSelectedRef.current === selectedEventId) return;
    prevSelectedRef.current = selectedEventId;
    if (!el || !cont) return;
    const r = el.getBoundingClientRect();
    const c = cont.getBoundingClientRect();
    if (r.top < c.top + 8 || r.bottom > c.bottom - 8) {
      cont.scrollTo({ top: cont.scrollTop + (r.top - c.top) - 96, behavior: 'smooth' });
    }
  }, [selectedEventId]);

  const lastArc = model.handshakeMeta.filter((h) => h.t <= time).slice(-1)[0];

  return (
    <div className="panel-inner">
      <div className="panel-scroll" ref={listRef}>
        <div className="chapter-head">
          <div className="eyebrow">
            <span className="eyebrow-num">{meta.number}</span>
            {meta.eyebrow}
          </div>
          <h1>{meta.title}</h1>
          <p className="chapter-blurb">{meta.blurb}</p>
          <div className="head-stats">
            <div>
              <strong>{model.events.length}</strong>
              <span>recorded events</span>
            </div>
            <div>
              <strong>7h 37m</strong>
              <span>take-off to last signal</span>
            </div>
            <div>
              <strong>0</strong>
              <span>positions after 18:22:12</span>
            </div>
          </div>
        </div>

        <div className="howto">
          <MapPin size={13} />
          <span>{meta.howTo}</span>
        </div>

        <div className="filter-row" role="group" aria-label="Filter recorded events">
          {(['all', 'radio', 'radar', 'satcom', 'acars', 'other'] as const).map((f) => (
            <button key={f} className={`filter-chip ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {KIND_LABEL[f]} <span>{counts[f] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="event-groups">
          {grouped.map((group) => {
            const pm = PHASE_META[group.phase];
            return (
              <section key={group.phase} className="event-group">
                <div className="event-group-head">
                  <span className="phase-bar" style={{ background: pm.color }} />
                  <span className="event-group-title">{pm.label}</span>
                  <span className="event-group-count">{group.events.length}</span>
                </div>
                <div className="event-list">
                  {group.events.map((ev) => {
                    const active = ev.id === selectedEventId;
                    const color = KIND_COLOR[ev.kind] ?? '#9fb0bd';
                    const isHandshake = ev.kind === 'satcom' && /handshake|log-on|satellite phone|failed handshake/i.test(ev.title);
                    return (
                      <button
                        key={ev.id}
                        ref={active ? selectedRef : undefined}
                        className={`event-row ${active ? 'active' : ''} ${ev.confidence !== 'high' && ev.confidence !== 'medium' ? 'low-conf' : ''}`}
                        onClick={() => onSelectEvent(ev)}
                      >
                        <span className="event-rail">
                          <span className="event-dot" style={{ background: color, boxShadow: active ? `0 0 0 4px ${color}22` : undefined }} />
                        </span>
                        <span className="event-body">
                          <span className="event-meta">
                            <span className="event-time">{fmtClock(ev.t, tz, true)}</span>
                            <span className="event-kicker">{ev.tracked_by.split(' (')[0]}</span>
                            {ev.lat != null ? <span className="event-pin" title="Position published"><MapPin size={10} /></span> : null}
                          </span>
                          <span className="event-title">{ev.title}</span>
                          {ev.confidence !== 'high' && (
                            <span className="event-flag">
                              {ev.confidence === 'low' || ev.kind === 'unverified' ? <AlertTriangle size={10} /> : null}
                              {ev.confidence === 'low (unverified press report)' ? 'Unverified press report' : ev.confidence === 'low' ? 'Low confidence / estimate' : ev.confidence === 'medium' ? 'Medium confidence' : ev.confidence}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
      {lastArc ? (
        <div className="panel-foot">
          <span className="pulse-dot cyan" />
          Latest signal: arc {lastArc.arc} · BTO {lastArc.bto.toLocaleString('en-US')} µs
        </div>
      ) : (
        <div className="panel-foot">
          <span className="pulse-dot amber" />
          Before the first satellite handshake
        </div>
      )}
    </div>
  );
}
