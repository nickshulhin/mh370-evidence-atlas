import { Pause, Play, SkipBack, SkipForward, LocateFixed, Radio } from 'lucide-react';
import type { TimeZoneMode } from '../types';
import {
  LAST_RADAR as LAST_RADAR_MS,
  FAILED_PING,
  FLIGHT_END,
  FLIGHT_START,
  LAST_RADAR,
  LAST_SIGNAL,
  LAST_VOICE,
  TAKEOFF,
  fmtClock,
  fmtDate,
  fmtDuration,
  shifted,
} from '../lib/time';
import {
  PHASE_META,
  phaseForTime,
  type FlightModel,
  type TimelineEvent,
} from '../lib/state';

interface PlaybackDockProps {
  time: number;
  onTime: (t: number) => void;
  playing: boolean;
  onPlaying: (p: boolean) => void;
  speed: number;
  onSpeed: (s: number) => void;
  tz: TimeZoneMode;
  model: FlightModel;
  event: TimelineEvent | null;
  activeArc: number | null;
  onPrev: () => void;
  onNext: () => void;
  onHome: () => void;
}

const SPEEDS = [
  { value: 60, label: '1×' },
  { value: 150, label: '2.5×' },
  { value: 300, label: '5×' },
  { value: 600, label: '10×' },
];

const MAJOR_TICKS = [
  { t: TAKEOFF, label: 'Take-off', tone: 'amber' },
  { t: LAST_VOICE, label: 'Voice lost', tone: 'amber' },
  { t: LAST_RADAR_MS, label: 'Radar lost', tone: 'red' },
  { t: Date.parse('2014-03-07T22:41:22Z'), label: 'Arc 5', tone: 'cyan' },
  { t: LAST_SIGNAL, label: 'Arc 7 · last signal', tone: 'violet' },
  { t: FAILED_PING, label: 'No reply', tone: 'red' },
];

export default function PlaybackDock({
  time,
  onTime,
  playing,
  onPlaying,
  speed,
  onSpeed,
  tz,
  model,
  event,
  activeArc,
  onPrev,
  onNext,
  onHome,
}: PlaybackDockProps) {
  const span = FLIGHT_END - FLIGHT_START;
  const pct = ((time - FLIGHT_START) / span) * 100;
  const phase = phaseForTime(time);
  const dateStr = fmtDate(time, tz);
  const myt = new Date(time + 8 * 3600000).toISOString().slice(11, 16);
  const utc = new Date(time).toISOString().slice(11, 16);
  const sinceTakeoff = time - TAKEOFF;
  const handshakes = model.handshakeMeta;

  return (
    <section className="playback-dock" aria-label="Flight playback timeline">
      <div className="dock-main">
        <div className="dock-transport">
          <button className="icon-btn ghost" onClick={onPrev} title="Previous recorded event (←)" aria-label="Previous recorded event">
            <SkipBack size={16} />
          </button>
          <button
            className="play-btn"
            onClick={() => onPlaying(!playing)}
            title={playing ? 'Pause (Space)' : 'Play (Space)'}
            aria-label={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" style={{ marginLeft: 2 }} />}
          </button>
          <button className="icon-btn ghost" onClick={onNext} title="Next recorded event (→)" aria-label="Next recorded event">
            <SkipForward size={16} />
          </button>
        </div>

        <div className="dock-clock">
          <div className="dock-time-row">
            <span className="dock-time">{fmtClock(time, tz, true)}</span>
            <span className="dock-tz">{tz === 'UTC' ? 'UTC' : 'MYT'}</span>
            <span className="dock-date">{dateStr}</span>
          </div>
          <div className="dock-sub">
            <span className="dock-phase" style={{ color: PHASE_META[phase].color }}>
              <span className="phase-dot" style={{ background: PHASE_META[phase].color }} />
              {PHASE_META[phase].label}
            </span>
            <span className="dock-sep">·</span>
            <span>{tz === 'UTC' ? `MYT ${myt}` : `UTC ${utc}`}</span>
            <span className="dock-sep">·</span>
            <span>{sinceTakeoff >= 0 ? `T+${fmtDuration(sinceTakeoff, true)}` : `T−${fmtDuration(-sinceTakeoff, true)}`}</span>
          </div>
        </div>

        <div className="dock-now hide-medium">
          <div className="dock-now-label">
            {activeArc != null ? (
              <>
                <Radio size={12} /> SATCOM · ARC {activeArc}
              </>
            ) : (
              'LATEST RECORDED EVENT'
            )}
          </div>
          <div className="dock-now-title">{event?.title ?? 'At the gate · Kuala Lumpur'}</div>
        </div>

        <div className="dock-actions">
          <div className="speed-group" role="group" aria-label="Playback speed">
            {SPEEDS.map((s) => (
              <button
                key={s.value}
                className={speed === s.value ? 'active' : ''}
                onClick={() => onSpeed(s.value)}
                title={`Play at ${s.label === '1×' ? '1 minute' : s.label === '2.5×' ? '2.5 minutes' : s.label === '5×' ? '5 minutes' : '10 minutes'} of flight per real second`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <button className="icon-btn ghost" onClick={onHome} title="Recentre the map on this chapter" aria-label="Recentre map">
            <LocateFixed size={16} />
          </button>
        </div>
      </div>

      <div className="dock-timeline">
        <div className="timeline-track-wrap">
          <div className="timeline-track">
            <div className="timeline-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="timeline-ticks" aria-hidden="true">
            {handshakes.map((h) => (
              <span
                key={h.arc}
                className={`timeline-tick ${activeArc != null && h.arc <= activeArc ? 'past' : ''} ${activeArc === h.arc ? 'current' : ''}`}
                style={{ left: `${((h.t - FLIGHT_START) / span) * 100}%` }}
              />
            ))}
          </div>
          <input
            className="timeline-range"
            type="range"
            min={FLIGHT_START}
            max={FLIGHT_END}
            step={1000}
            value={Math.min(FLIGHT_END, Math.max(FLIGHT_START, time))}
            onChange={(e) => onTime(Number(e.target.value))}
            aria-label="Scrub flight time"
            aria-valuetext={`${fmtClock(time, tz)} ${tz}`}
          />
        </div>
        <div className="timeline-labels" aria-hidden="true">
          {MAJOR_TICKS.map((tick) => {
            const p = ((tick.t - FLIGHT_START) / span) * 100;
            return (
              <button
                key={tick.label}
                className={`timeline-label tone-${tick.tone} ${p > 88 ? 'align-right' : ''} ${p < 10 ? 'align-left' : ''}`}
                style={{ left: `${p}%` }}
                onClick={() => onTime(tick.t)}
                tabIndex={-1}
                title={`${tick.label} · ${fmtClock(tick.t, tz, false)} ${tz}`}
              >
                <span className="timeline-label-time">{fmtClock(tick.t, tz, false)}</span>
                <span>{tick.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
