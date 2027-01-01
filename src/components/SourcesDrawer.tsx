import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Search, X, Archive } from 'lucide-react';
import { KIND_LABEL, REFERENCES, type ReferenceKind } from '../data/references';

interface SourcesDrawerProps {
  open: boolean;
  onClose: () => void;
}

const KIND_ORDER: ReferenceKind[] = ['official', 'peer-reviewed', 'independent', 'data', 'attribution', 'secondary', 'image'];

export default function SourcesDrawer({ open, onClose }: SourcesDrawerProps) {
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REFERENCES;
    return REFERENCES.filter((r) =>
      `${r.short} ${r.title} ${r.publisher} ${r.note ?? ''}`.toLowerCase().includes(q),
    );
  }, [query]);
  if (!open) return null;
  return (
    <>
      <div className="drawer-scrim" onClick={onClose} />
      <aside className="sources-drawer" aria-label="Sources and licences">
        <div className="drawer-head">
          <div>
            <div className="eyebrow eyebrow-small">Open evidence</div>
            <h2><BookOpen size={18} /> Sources &amp; licences</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close sources"><X size={17} /></button>
        </div>
        <div className="drawer-intro">
          <p>
            Nothing in this atlas is invented. Every event, coordinate, area and model value is tied to one of the references below. Where sources disagree, or where a value is derived, traced or modelled rather than recorded, the interface says so.
          </p>
          <div className="drawer-search">
            <Search size={14} />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Filter sources — e.g. Inmarsat, CSIRO, weather…" aria-label="Filter sources" />
          </div>
        </div>
        <div className="drawer-scroll">
          {KIND_ORDER.map((kind) => {
            const refs = filtered.filter((r) => r.kind === kind);
            if (!refs.length) return null;
            return (
              <section key={kind} className="source-group">
                <div className="source-group-title">{KIND_LABEL[kind]} <span>{refs.length}</span></div>
                {refs.map((r) => (
                  <article key={r.id} className="source-card">
                    <div className="source-card-top">
                      <h3>{r.title}</h3>
                      <span className="source-date">{r.date}</span>
                    </div>
                    <div className="source-publisher">{r.publisher}</div>
                    {r.note && <p className="source-note">{r.note}</p>}
                    <div className="source-links">
                      <a href={r.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /> Open source</a>
                      {r.archive && <a href={r.archive} target="_blank" rel="noopener noreferrer"><Archive size={12} /> Alternate copy</a>}
                      {r.accessed && <span>Accessed {r.accessed}</span>}
                    </div>
                  </article>
                ))}
              </section>
            );
          })}
          {filtered.length === 0 && <p className="empty-search">No source matches “{query}”.</p>}

          <section className="source-group">
            <div className="source-group-title">How to reuse this atlas</div>
            <div className="licence-card">
              <p><strong>Open data used here.</strong> Several derived and traced layers come from the <em>MH370 Open Search Map</em> (lilani-dk, CC BY 4.0). Official coverage data is © the Governments of Australia, Malaysia and the People’s Republic of China, released under CC BY 4.0 through Geoscience Australia. Derived/traced layers from the open map remain CC BY 4.0 and are credited in each layer’s popup.</p>
              <p><strong>Images.</strong> Debris photographs are ATSB figures (CC BY 3.0 Australia) or Geoscience Australia Record 2017/11 (CC BY 4.0), with the original credit on each image. The aircraft photograph is “MAS plane.jpg” by Ohconfucius, CC BY-SA 2.0, via Wikimedia Commons.</p>
              <p><strong>Base maps.</strong> Vector geography and labels come from OpenFreeMap’s Fiord style (OpenMapTiles, © OpenStreetMap contributors). Seabed relief is the GEBCO 2026 Grid WMS (GEBCO Compilation Group). The Blue Marble basemap is NASA’s Shaded Relief and Bathymetry imagery via NASA EOSDIS GIBS. No key-required commercial basemaps are used.</p>
              <p><strong>Limits.</strong> The flight path after IGARI is traced from a published figure, not raw radar data. Find positions are approximate. Drift paths are model output. Weather and currents are reanalyses. The absence of published data is shown as “not published”, not filled with an estimate.</p>
              <p><strong>Crash-site candidates.</strong> The unsearched-gap polygons and the priority-window outline are derived by the atlas from the published 7th-arc band, ATSB 2016 priority-window latitudes and the ATSB/Ocean Infinity coverage layers (CC BY 4.0; see <em>scripts/build_crash_candidates.py</em>). The CSIRO 50 km zone, Nesterov 28–30°S segment and all distances/areas are derived visual footprints in a local km grid, not official contours. Published point estimates remain the responsibility of their authors. Grades B–D are chapter-specific and are not probabilities.</p>
            </div>
          </section>
        </div>
      </aside>
    </>
  );
}
