import { BookOpen, Info, Layers3 } from 'lucide-react';
import type { ChapterId, TimeZoneMode } from '../types';
import { CHAPTERS } from '../data/chapters';

interface TopBarProps {
  chapter: ChapterId;
  onChapter: (id: ChapterId) => void;
  tz: TimeZoneMode;
  onTz: (tz: TimeZoneMode) => void;
  onLayers: () => void;
  layersOpen: boolean;
  onSources: () => void;
  onMethod: () => void;
  compact?: boolean;
}

function Mark() {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true" className="brand-mark">
      <circle cx="20" cy="20" r="18" stroke="rgba(156,224,247,0.25)" strokeWidth="1" />
      <path d="M8 25.5c7.2-9.2 15.6-12.5 24.4-10.2" stroke="#ffb454" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 29.2c6.8-5.4 14.8-6.7 21.7-3.4" stroke="#5cd7ff" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="2.5 2.5" />
      <path d="M14 15.5c5.8-3.5 12.1-3 17.5 1.4" stroke="#ffb454" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="27.2" cy="15.1" r="2.4" fill="#050b13" stroke="#ffb454" strokeWidth="1.5" />
      <circle cx="12.5" cy="25" r="1.2" fill="#5cd7ff" />
    </svg>
  );
}

export default function TopBar({
  chapter,
  onChapter,
  tz,
  onTz,
  onLayers,
  layersOpen,
  onSources,
  onMethod,
}: TopBarProps) {
  const layersDisabled = chapter === 'aircraft' || chapter === 'chronology';
  return (
    <header className="topbar">
      <button className="brand" onClick={() => onChapter('flight')} aria-label="MH370 Evidence Atlas — go to flight map">
        <Mark />
        <span className="brand-text">
          <span className="brand-title">
            MH<span>370</span>
            <em>Evidence Atlas</em>
          </span>
          <span className="brand-sub">Malaysia Airlines Flight 370 · 7–8 March 2014</span>
        </span>
      </button>

      <nav className="chapter-nav" aria-label="Chapters">
        {CHAPTERS.map((c) => (
          <button
            key={c.id}
            className={`chapter-tab ${chapter === c.id ? 'active' : ''}`}
            onClick={() => onChapter(c.id)}
            aria-current={chapter === c.id ? 'page' : undefined}
          >
            <span className="chapter-num">{c.number}</span>
            <span className="chapter-name">{c.label}</span>
          </button>
        ))}
      </nav>

      <div className="topbar-tools">
        <div className="live-pill hide-narrow" title="Deep-sea search resumed 6 December 2026; contract extended to 30 June 2027. No find announced as of 1 January 2027.">
          <span className="live-dot" />
          <span>Search open · to 30 Jun 2027</span>
        </div>
        <div className="tz-toggle" role="group" aria-label="Time zone">
          <button className={tz === 'UTC' ? 'active' : ''} onClick={() => onTz('UTC')} title="Coordinated Universal Time">
            UTC
          </button>
          <button className={tz === 'MYT' ? 'active' : ''} onClick={() => onTz('MYT')} title="Malaysia Time (UTC+8)">
            MYT
          </button>
        </div>
        <button
          className={`tool-btn ${layersOpen ? 'active' : ''}`}
          onClick={onLayers}
          disabled={layersDisabled}
          title={layersDisabled ? 'No map layers in this chapter' : 'Map layers & basemap'}
        >
          <Layers3 size={15} strokeWidth={1.8} />
          <span className="hide-mobile">Layers</span>
        </button>
        <button className="tool-btn" onClick={onSources} title="All sources and licences">
          <BookOpen size={15} strokeWidth={1.8} />
          <span className="hide-mobile">Sources</span>
        </button>
        <button className="tool-btn icon-only" onClick={onMethod} title="How to read this map: evidence types and uncertainty" aria-label="Method and uncertainty">
          <Info size={16} strokeWidth={1.8} />
        </button>
      </div>
    </header>
  );
}
