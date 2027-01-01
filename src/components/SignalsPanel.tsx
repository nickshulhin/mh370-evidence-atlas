import { useState } from 'react';
import { PhoneMissed, Phone, Radio, Satellite, Clock3, Info } from 'lucide-react';
import type { TimeZoneMode } from '../types';
import { CHAPTER_BY_ID } from '../data/chapters';
import { fmtClock, fmtDate } from '../lib/time';
import type { FlightModel, HandshakeMeta } from '../lib/state';

interface SignalsPanelProps {
  model: FlightModel;
  time: number;
  selectedArc: number | null;
  onSelectArc: (arc: number, t: number) => void;
  onTime: (t: number) => void;
  tz: TimeZoneMode;
}

const CALLS = [
  {
    id: 'call1',
    t: '2014-03-07T18:39:58Z',
    label: 'Unanswered satellite call 1',
    detail: 'Ground-to-air call from the operator. The SDU acknowledges the call, but nobody answers. BFO ≈ 88 Hz; no usable BTO, so this adds no ring.',
  },
  {
    id: 'call2',
    t: '2014-03-07T23:14:03Z',
    label: 'Unanswered satellite call 2',
    detail: 'A second unanswered call. BFO ≈ 217 Hz; again no usable BTO. Together with the 18:39 call, the frequency shift supports a track heading south.',
  },
];
const FAILED_PING_T = Date.parse('2014-03-08T01:15:56Z');

function SignalChart({ model, selectedArc, onSelectArc }: { model: FlightModel; selectedArc: number | null; onSelectArc: (arc: number, t: number) => void }) {
  const hs = [...model.handshakeMeta].sort((a, b) => a.arc - b.arc);
  const t0 = Date.parse('2014-03-07T18:15:00Z');
  const t1 = Date.parse('2014-03-08T00:35:00Z');
  const x = (t: number) => 34 + ((t - t0) / (t1 - t0)) * 292;
  const bfoMax = 270;
  const yBfo = (v: number) => 92 - (v / bfoMax) * 70;
  const btoMin = 11000;
  const btoMax = 19000;
  const yBto = (v: number) => 160 - ((v - btoMin) / (btoMax - btoMin)) * 46;
  const callPts = [
    { t: Date.parse('2014-03-07T18:39:58Z'), bfo: 88, label: 'C1' },
    { t: Date.parse('2014-03-07T23:14:03Z'), bfo: 217, label: 'C2' },
  ];
  const pathBfo = hs.map((h, i) => `${i === 0 ? 'M' : 'L'}${x(h.t).toFixed(1)},${yBfo(h.bfo).toFixed(1)}`).join(' ');
  const pathBto = hs.map((h, i) => `${i === 0 ? 'M' : 'L'}${x(h.t).toFixed(1)},${yBto(h.bto).toFixed(1)}`).join(' ');
  return (
    <svg className="signal-chart" viewBox="0 0 340 190" role="img" aria-label="Burst frequency offset and burst timing offset of the seven handshakes and two unanswered calls">
      <text x="6" y="12" className="sc-title">BFO · Hz</text>
      <text x="6" y="112" className="sc-title">BTO · µs</text>
      {[0, 90, 180, 270].map((v) => (
        <g key={v}>
          <line x1="34" x2="326" y1={yBfo(v)} y2={yBfo(v)} stroke="rgba(160,190,210,0.11)" strokeWidth="1" />
          <text x="30" y={yBfo(v) + 3} textAnchor="end" className="sc-axis">{v}</text>
        </g>
      ))}
      {[11000, 15000, 19000].map((v) => (
        <g key={v}>
          <line x1="34" x2="326" y1={yBto(v)} y2={yBto(v)} stroke="rgba(160,190,210,0.11)" strokeWidth="1" />
          <text x="30" y={yBto(v) + 3} textAnchor="end" className="sc-axis">{(v / 1000).toFixed(0)}k</text>
        </g>
      ))}
      {[Date.parse('2014-03-07T18:25:00Z'), Date.parse('2014-03-07T21:41:00Z'), Date.parse('2014-03-08T00:11:00Z')].map((t, i) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1="16" y2="164" stroke="rgba(160,190,210,0.08)" strokeDasharray="2 3" />
          <text x={x(t)} y="180" textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'} className="sc-axis">{fmtClock(t, 'UTC', false)}</text>
        </g>
      ))}
      <path d={pathBfo} fill="none" stroke="#5cd7ff" strokeWidth="1.7" strokeLinejoin="round" opacity="0.85" />
      <path d={pathBto} fill="none" stroke="#ffb454" strokeWidth="1.7" strokeLinejoin="round" opacity="0.85" />
      {callPts.map((c) => (
        <g key={c.label}>
          <rect x={x(c.t) - 3.6} y={yBfo(c.bfo) - 3.6} width="7.2" height="7.2" transform={`rotate(45 ${x(c.t)} ${yBfo(c.bfo)})`} fill="#0a1620" stroke="#ff7ea2" strokeWidth="1.5" />
          <text x={x(c.t)} y={yBfo(c.bfo) - 8} textAnchor="middle" className="sc-point-label" fill="#ff9eb9">{c.label}</text>
        </g>
      ))}
      {hs.map((h) => {
        const active = selectedArc === h.arc;
        return (
          <g key={h.arc} className="sc-point" onClick={() => onSelectArc(h.arc, h.t)} style={{ cursor: 'pointer' }}>
            <circle cx={x(h.t)} cy={yBfo(h.bfo)} r={active ? 5.6 : 4} fill={h.arc === 7 ? '#ffb454' : '#5cd7ff'} stroke="#06111a" strokeWidth="1.4" />
            <text x={x(h.t)} y={yBfo(h.bfo) - 8} textAnchor="middle" className="sc-point-label">{h.arc}</text>
            <circle cx={x(h.t)} cy={yBto(h.bto)} r={active ? 5.2 : 3.8} fill={h.arc === 7 ? '#ffb454' : '#5cd7ff'} stroke="#06111a" strokeWidth="1.4" />
          </g>
        );
      })}
    </svg>
  );
}

export default function SignalsPanel({ model, time, selectedArc, onSelectArc, onTime, tz }: SignalsPanelProps) {
  const meta = CHAPTER_BY_ID.signals;
  const [expanded, setExpanded] = useState<number | null>(null);
  const activeArc = model.handshakeMeta.filter((h) => h.t <= time).slice(-1)[0]?.arc ?? null;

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
            <div><strong>7</strong><span>handshakes with BTO</span></div>
            <div><strong>2</strong><span>unanswered calls</span></div>
            <div><strong>1</strong><span>failed interrogation</span></div>
          </div>
        </div>

        <div className="howto">
          <Radio size={13} />
          <span>{meta.howTo}</span>
        </div>

        <div className="signal-chart-card">
          <div className="mini-head">
            <span>Signal fingerprint</span>
            <span className="mini-legend"><i className="dot cyan" /> BFO <i className="dot amber" /> BTO <i className="diamond pink" /> calls</span>
          </div>
          <SignalChart model={model} selectedArc={selectedArc} onSelectArc={onSelectArc} />
          <p className="chart-note">
            BFO is the frequency shift of each burst (Hz); BTO is its round-trip timing (µs). Tap a numbered point to open that arc. Values: Ashton et al. (2015), Tables 1 &amp; 6.
          </p>
        </div>

        <div className="section-title-row">
          <span>The seven arcs</span>
          <span className="mono-dim">click to highlight</span>
        </div>

        <div className="handshake-list">
          {model.handshakeMeta.map((h) => {
            const isSelected = selectedArc === h.arc;
            const isActive = activeArc === h.arc;
            const happened = h.t <= time;
            return (
              <div key={h.arc} className={`handshake-card ${isSelected ? 'selected' : ''} ${isActive ? 'active' : ''} ${happened ? 'happened' : ''}`}>
                <button className="handshake-main" onClick={() => onSelectArc(h.arc, h.t)}>
                  <span className={`arc-badge ${h.arc === 7 ? 'seven' : ''}`}>{h.arc}</span>
                  <span className="handshake-body">
                    <span className="handshake-top">
                      <span className="handshake-time">{fmtDate(h.t, tz).slice(5)} · {fmtClock(h.t, tz, true)} {tz}</span>
                      <span className={`initiator ${h.initiator === 'Aircraft' ? 'air' : 'ground'}`}>
                        {h.initiator === 'Aircraft' ? <Satellite size={10} /> : <Radio size={10} />}
                        {h.initiator}
                      </span>
                    </span>
                    <span className="handshake-title">{h.headline}</span>
                    <span className="handshake-data">
                      <span><b>BTO</b> {h.bto.toLocaleString('en-US')} µs</span>
                      <span><b>BFO</b> {h.bfo} Hz</span>
                      <span><b>Arc</b> {h.arc}</span>
                    </span>
                  </span>
                </button>
                <button
                  className="handshake-more"
                  onClick={() => setExpanded(expanded === h.arc ? null : h.arc)}
                  aria-expanded={expanded === h.arc}
                >
                  {expanded === h.arc ? 'Less' : 'What it means'}
                </button>
                {expanded === h.arc && (
                  <div className="handshake-detail">
                    <p>{h.detail}</p>
                    <p className="tiny-note">Recorded burst time: {h.time_utc}. BTO corrected for log-on bias where applicable; BFO from Ashton et al. Table 1/6. A handshake means the terminal was alive — it does not carry a position, speed or altitude.</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="section-title-row">
          <span>Calls &amp; the final silence</span>
        </div>
        <div className="signal-extras">
          {CALLS.map((c) => {
            const t = Date.parse(c.t);
            return (
              <button key={c.id} className="signal-extra" onClick={() => onTime(t)} title="Jump playback to this time">
                <span className="extra-icon"><PhoneMissed size={15} /></span>
                <span>
                  <span className="extra-title">{c.label}</span>
                  <span className="extra-meta">{fmtClock(t, tz, true)} {tz} · BFO only</span>
                  <span className="extra-text">{c.detail}</span>
                </span>
              </button>
            );
          })}
          <button className="signal-extra" onClick={() => onTime(FAILED_PING_T)} title="Jump playback to this time">
            <span className="extra-icon"><Clock3 size={15} /></span>
            <span>
              <span className="extra-title">Failed interrogation — no reply</span>
              <span className="extra-meta">{fmtClock(FAILED_PING_T, tz, true)} {tz}</span>
              <span className="extra-text">
                The ground station interrogates the terminal at 01:15:56, 01:16:06 and 01:16:15 UTC. No answer. Between the last transmission at 00:19:37 and this moment, the aircraft ceased to be able to communicate.
              </span>
            </span>
          </button>
        </div>

        <div className="explainer-grid">
          <div className="explainer-card">
            <div className="explainer-icon cyan"><Radio size={16} /></div>
            <h3>BTO → distance → ring</h3>
            <p>
              The ground station times a burst from Perth to the satellite, down to the aircraft and back. That round trip fixes the aircraft’s distance from Inmarsat-3 F1. All points at that distance form a ring around the sub-satellite point.
            </p>
          </div>
          <div className="explainer-card">
            <div className="explainer-icon amber"><Satellite size={16} /></div>
            <h3>BFO → motion → part of the ring</h3>
            <p>
              The received frequency is shifted by the relative motion of aircraft and satellite (Doppler). BFO cannot give a unique position, but combined with aircraft performance it separates a northern track from a southern one.
            </p>
          </div>
          <div className="explainer-card">
            <div className="explainer-icon violet"><Info size={16} /></div>
            <h3>What a handshake does not say</h3>
            <p>
              A log-on interrogation checks that the terminal is alive. Its automatic reply contains no position, heading, speed or altitude. The 7th arc is therefore a line of possible positions — not a crash site.
            </p>
          </div>
          <div className="explainer-card">
            <div className="explainer-icon green"><Phone size={16} /></div>
            <h3>Why the final log-on matters</h3>
            <p>
              At 00:19:29 UTC the aircraft asked to log on again, was answered, sent its last burst eight seconds later, and never reconnected its in-flight entertainment system. Investigators assess fuel exhaustion and a temporary power interruption as the most likely explanation.
            </p>
          </div>
        </div>

        <div className="source-strip">
          <span>Sources for this chapter</span>
          <span className="mono-dim">Ashton et al. 2015 · ATSB 2017 · SIR 2018 · DSTG 2016</span>
        </div>
      </div>
      <div className="panel-foot">
        <span className="pulse-dot cyan" />
        {activeArc ? `Playback is at arc ${activeArc}${selectedArc && selectedArc !== activeArc ? ` · inspecting arc ${selectedArc}` : ''}` : 'Before the first satellite handshake'}
      </div>
    </div>
  );
}

export type { HandshakeMeta };
