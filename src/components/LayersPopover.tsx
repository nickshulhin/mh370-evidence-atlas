import { useEffect } from 'react';
import { Layers3, RotateCcw, X } from 'lucide-react';
import type { BasemapId } from '../types';
import {
  BASEMAPS,
  CHAPTER_DEFAULT_LAYERS,
  LAYER_BY_ID,
  LAYERS_BY_CHAPTER,
} from '../data/chapters';
import { EvidenceBadge } from './ui';

interface LayersPopoverProps {
  open: boolean;
  chapter: string;
  layers: Record<string, boolean>;
  onToggle: (id: string) => void;
  basemap: BasemapId;
  onBasemap: (b: BasemapId) => void;
  onReset: (defaults: Record<string, boolean>) => void;
  onClose: () => void;
}

export default function LayersPopover({ open, chapter, layers, onToggle, basemap, onBasemap, onReset, onClose }: LayersPopoverProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const ids = LAYERS_BY_CHAPTER[chapter as keyof typeof LAYERS_BY_CHAPTER] ?? [];
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const def = LAYER_BY_ID[id];
    if (!def) continue;
    if (!groups.has(def.group)) groups.set(def.group, []);
    groups.get(def.group)!.push(id);
  }

  return (
    <>
      <div className="popover-scrim" onClick={onClose} />
      <section className="layers-popover" aria-label="Map layers and basemap">
        <div className="layers-head">
          <div>
            <div className="eyebrow eyebrow-small">Map controls</div>
            <h2><Layers3 size={16} /> Layers &amp; basemap</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close layers panel"><X size={16} /></button>
        </div>

        <div className="basemap-picker">
          {BASEMAPS.map((b) => (
            <button key={b.id} className={`basemap-btn ${basemap === b.id ? 'active' : ''}`} onClick={() => onBasemap(b.id)}>
              <span className={`basemap-thumb thumb-${b.id}`} />
              <span><strong>{b.label}</strong><em>{b.sub}</em></span>
            </button>
          ))}
        </div>

        <div className="layers-list">
          {Array.from(groups.entries()).map(([group, groupIds]) => (
            <div key={group} className="layer-group">
              <div className="layer-group-title">{group}</div>
              {groupIds.map((id) => {
                const def = LAYER_BY_ID[id];
                return (
                  <label key={id} className={`layer-row ${layers[id] ? 'on' : ''}`}>
                    <span className="layer-text">
                      <span className="layer-label">{def.label}</span>
                      {def.sub && <span className="layer-sub">{def.sub}</span>}
                      <EvidenceBadge level={def.evidence} />
                    </span>
                    <input type="checkbox" checked={!!layers[id]} onChange={() => onToggle(id)} />
                    <span className="switch" aria-hidden="true"><i /></span>
                  </label>
                );
              })}
            </div>
          ))}
        </div>

        <div className="layers-foot">
          <button className="text-btn" onClick={() => onReset(CHAPTER_DEFAULT_LAYERS[chapter as keyof typeof CHAPTER_DEFAULT_LAYERS] ?? {})}>
            <RotateCcw size={12} /> Reset layers for this chapter
          </button>
          <span className="tiny-note">Every overlay carries a provenance label and a source link in the panels.</span>
        </div>
      </section>
    </>
  );
}
