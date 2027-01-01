import { AlertTriangle, Crosshair, Database } from 'lucide-react';
import type { AtlasData } from '../lib/data';
import { CHAPTER_BY_ID } from '../data/chapters';
import { SourceLink } from './ui';

interface CrashPanelProps {
  data: AtlasData;
  selectedId: string;
  onSelect: (id: string) => void;
}

const GRADE_ORDER = ['B', 'C', 'D'] as const;

function rowNote(site: any): string {
  const m = site.metrics;
  const area = m.areaKm2 != null ? `${Number(m.areaKm2).toLocaleString('en-US')} km²` : 'point estimate';
  const centre = `${Math.abs(m.center[1]).toFixed(2)}°S ${Math.abs(m.center[0]).toFixed(2)}°E`;
  if (site.id === 'csiro-best') return `35.6°S 92.8°E · 50 km derived zone · 99.9% searched`;
  if (site.id === 'ulich-ellipse') return `${area} · 1σ ellipse · 99.94% searched`;
  if (site.id === 'nesterov-28-30') return `28–30°S · ${area} · 87% already searched`;
  if (site.id === 'blelly-35-7') return `${centre} · outside ±25 NM band`;
  if (site.id === 'hardy-39-4') return `${centre} · outside band · inside ATSB coverage`;
  if (site.kind === 'derived gap') return `${centre} · ${area} · outside mapped sonar`;
  return `${centre} · ${area}`;
}

export default function CrashPanel({ data, selectedId, onSelect }: CrashPanelProps) {
  const meta = CHAPTER_BY_ID.crash;
  const D = data.crashData;
  const sites: any[] = D.sites ?? [];
  const conf = D.confidence ?? {};
  const checks: any[] = D.checks ?? [];
  const keyChecks = ['band', 'union', 'fpr', 'fpr-res', 'oi25-res'].map((id) => checks.find((c) => c.id === id)).filter(Boolean);

  return (
    <div className="panel-inner">
      <div className="panel-scroll crash-panel-scroll">
        <div className="chapter-head">
          <div className="eyebrow">
            <span className="eyebrow-num">{meta.number}</span>
            {meta.eyebrow}
          </div>
          <h1>{meta.title}</h1>
          <p className="chapter-blurb">{meta.blurb}</p>
          <div className="head-stats">
            <div><strong>0</strong><span>confirmed sites</span></div>
            <div><strong>11</strong><span>candidate regions</span></div>
            <div><strong>598 km²</strong><span>mapped gap in priority window</span></div>
          </div>
        </div>

        <div className="howto">
          <Crosshair size={13} />
          <span>{meta.howTo}</span>
        </div>

        <div className="crash-grade-legend">
          {(['A', 'B', 'C', 'D'] as const).map((k) => {
            const g = conf[k];
            if (!g) return null;
            return (
              <div key={k} className={`crash-grade-row ${k === 'A' ? 'empty' : ''}`}>
                <span className="crash-grade-letter" style={{ color: g.color, borderColor: `${g.color}66`, background: `${g.color}12` }}>{k}</span>
                <div>
                  <strong style={{ color: g.color }}>{g.label} <em>{g.count === 0 ? '· none' : `· ${g.count}`}</em></strong>
                  <p>{k === 'A' ? 'No verified wreckage location exists.' : g.definition}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="section-title-row">
          <span>Candidate regions</span>
          <span className="mono-dim">select to frame &amp; inspect</span>
        </div>

        {GRADE_ORDER.map((grade) => {
          const list = sites.filter((s) => s.confidence === grade);
          if (!list.length) return null;
          return (
            <div key={grade} className="crash-group">
              <div className="crash-group-head">
                <span className="crash-group-pill" style={{ color: conf[grade].color, borderColor: `${conf[grade].color}55`, background: `${conf[grade].color}0f` }}>{grade} · {conf[grade].label}</span>
                <span className="mono-dim">{list.length} {list.length === 1 ? 'site' : 'sites'}</span>
              </div>
              <div className="crash-list">
                {list.map((s) => {
                  const active = selectedId === s.id;
                  return (
                    <button key={s.id} className={`crash-row ${active ? 'active' : ''}`} onClick={() => onSelect(s.id)}>
                      <span className="crash-num" style={{ background: `${s.color}1e`, color: s.color, borderColor: `${s.color}99` }}>{s.num}</span>
                      <span className="crash-row-body">
                        <span className="crash-row-top">
                          <span className="crash-row-name">{s.name}</span>
                        </span>
                        <span className="crash-row-sub">{rowNote(s)}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        <div className="section-title-row">
          <span>How the gaps were calculated</span>
          <span className="mono-dim">set subtraction</span>
        </div>
        <div className="crash-method-card card">
          <div className="card-kicker"><Database size={13} /> Geometric calculation, no probability model</div>
          <div className="crash-formula">
            <span>Priority window</span>
            <code>(7th-arc band ±25 NM ∩ 32.5–36°S)</code>
            <span>minus mapped sonar coverage</span>
            <code>(ATSB 2014–17 ∪ Ocean Infinity 2018)</code>
            <span>equals</span>
            <code>598 km² of mapped gaps</code>
          </div>
          <div className="crash-checks">
            {keyChecks.map((c) => (
              <div key={c.id}>
                <span>{c.label}</span>
                <strong>{c.value}</strong>
              </div>
            ))}
          </div>
          <p className="tiny-note">
            All areas are computed from the atlas layers in a local equirectangular grid; they are geometric, not official statistics. The 2014–17 layer is simplified official coverage; the 2018 layer is traced from update maps at roughly 1 km per pixel, so small holes inside shaded areas cannot be seen.
          </p>
          <div className="inline-sources">
            <SourceLink refId="ATSB2016FPR" />
            <SourceLink refId="GEOSCIENCE" />
            <SourceLink refId="OPENMAP" label="Coverage layer provenance" />
          </div>
        </div>

        <div className="section-title-row">
          <span>What is — and is not — used</span>
        </div>
        <div className="crash-constraints card">
          <ul className="plain-list">
            <li><b>Satellite geometry:</b> the 7th arc and the ±25 NM band (99% of DSTG end points) set the search datum.</li>
            <li><b>Official search record:</b> the 2016 First Principles Review priority window, ATSB 2014–17 coverage, Ocean Infinity 2018 coverage and the un-mapped 2025–27 target.</li>
            <li><b>Published estimates:</b> CSIRO, Ulich et al., Nesterov, Blelly &amp; Marchand and Hardy are plotted as published hypotheses — not endorsed as facts.</li>
            <li><b>Negative and excluded lines:</b> the 2014 surface search latitude argument; acoustic detections discounted; WSPR claims not treated as sufficient evidence (ATSB, 2022).</li>
            <li><b>Not used:</b> a probability density surface, bathymetry, sonar detection-probability or search-effort weighting. No weights are invented.</li>
          </ul>
          <div className="inline-sources">
            <SourceLink refId="ATSB2016FPR" />
            <SourceLink refId="ATSB2017" />
            <SourceLink refId="CSIRO2017" />
            <SourceLink refId="NESTEROV2018" />
            <SourceLink refId="ATSB2022" />
          </div>
        </div>

        <div className="crash-limit">
          <AlertTriangle size={13} />
          <div>
            <strong>No location is confirmed</strong>
            <p>Grade A is empty. Grades B–D combine provenance, consistency with official constraints and search outcome. They are not probabilities that wreckage lies at a site. The coverage layers are imperfect, the 2025–27 target is unmapped, and no physical evidence fixes a point.</p>
          </div>
        </div>
      </div>
      <div className="panel-foot">
        <span className="pulse-dot amber" />
        {sites.find((s) => s.id === selectedId)?.name ?? 'Select a candidate site'}
      </div>
    </div>
  );
}
