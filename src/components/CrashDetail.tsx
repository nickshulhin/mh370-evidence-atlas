import { AlertTriangle, CheckCircle2, Crosshair, Database, Info, MapPin, Ruler, Waves, Wind } from 'lucide-react';
import type { AtlasData } from '../lib/data';
import { EvidenceBadge, SectionLabel, SourceLink, formatCoord } from './ui';

interface CrashDetailProps {
  data: AtlasData;
  selectedId: string;
}

function coord(lat: number, lon: number) {
  return formatCoord(lat, lon, 3);
}

function coverageText(site: any): string {
  const m = site.metrics;
  if (m.geometryClass === 'polygon') {
    if (site.kind === 'derived gap') return `0% inside mapped coverage · ${Number(m.residualKm2).toLocaleString('en-US')} km² outside (the whole polygon)`;
    return `${m.coveragePct.toFixed(2)}% inside mapped coverage · ${Number(m.residualKm2).toLocaleString('en-US')} km² outside`;
  }
  if (m.coveredByMappedSearch) {
    const where = m.inAtsbCoverage && m.inOi2018Coverage
      ? 'inside mapped ATSB 2014–17 and OI 2018 coverage'
      : m.inAtsbCoverage
        ? 'inside mapped ATSB 2014–17 coverage'
        : 'inside mapped Ocean Infinity 2018 coverage';
    return `Point ${where}`;
  }
  return 'Point outside mapped ATSB 2014–17 and OI 2018 coverage';
}

function zoneText(site: any): string {
  const m = site.metrics;
  if (m.geometryClass === 'polygon') return `${m.oi2025ZonePct.toFixed(0)}% inside the approximate ±45 NM envelope`;
  return m.inOi2025Zone ? 'Inside the approximate ±45 NM envelope' : 'Outside the approximate ±45 NM envelope';
}

export default function CrashDetail({ data, selectedId }: CrashDetailProps) {
  const D = data.crashData;
  const sites: any[] = D.sites ?? [];
  const site = sites.find((s) => s.id === selectedId) ?? sites[0];
  if (!site) return <div className="empty-panel"><Info size={18} /><p>Select a candidate site.</p></div>;

  const conf = D.confidence?.[site.confidence] ?? { label: site.confidenceLabel, color: site.color, definition: '' };
  const m = site.metrics;
  const sea = m.seaState;
  const cur = m.current;
  const isPolygon = m.geometryClass === 'polygon';
  const lat = m.center[1], lon = m.center[0];
  const publishedPoint: [number, number] | null = m.publishedPoint ?? null;

  return (
    <>
      <div className="now-head crash-detail-head">
        <div className="now-kicker">
          <span className="eyebrow-num" style={{ color: site.color, borderColor: `${site.color}66` }}>SITE {site.num}</span>
          <span className="crash-conf-pill" style={{ color: conf.color, borderColor: `${conf.color}66`, background: `${conf.color}12` }}>{conf.label}</span>
          <span>{site.kind}</span>
        </div>
        <h2>{site.name}</h2>
        <p className="now-detail">{site.summary}</p>
      </div>

      <div className="right-scroll crash-scroll">
        <div className="crash-confidence" style={{ borderColor: `${conf.color}40`, background: `linear-gradient(135deg, ${conf.color}12, rgba(9,20,30,0.5))` }}>
          <span className="crash-grade-big" style={{ color: conf.color, borderColor: `${conf.color}66`, background: `${conf.color}14` }}>{site.confidence}</span>
          <div>
            <strong style={{ color: conf.color }}>{conf.label}</strong>
            <p>{conf.definition}</p>
            {conf.note && <p className="crash-conf-note">{conf.note}</p>}
          </div>
        </div>

        <SectionLabel right={<EvidenceBadge level={site.kind === 'derived gap' ? 'derived' : 'modelled'} />}>Why this place was picked up</SectionLabel>
        <div className="crash-basis">
          <Crosshair size={15} />
          <div>
            {site.selectionBasis.map((p: string, i: number) => <p key={i}>{p}</p>)}
          </div>
        </div>

        <div className="crash-calc">
          <div className="card-kicker"><Database size={13} /> Scientific calculation</div>
          <p>{site.calculation}</p>
          <div className="inline-sources">
            <SourceLink refId="OPENMAP" label="Derived layer inputs & provenance" />
            <SourceLink refId="ATSB2016FPR" />
          </div>
        </div>

        <SectionLabel>Evidence for and against</SectionLabel>
        <div className="crash-procon">
          <div className="crash-pro">
            <h4><CheckCircle2 size={13} /> For this candidate</h4>
            <ul>
              {site.evidenceFor.map((t: string, i: number) => <li key={i}>{t}</li>)}
            </ul>
          </div>
          <div className="crash-con">
            <h4><AlertTriangle size={13} /> Against / limits</h4>
            <ul>
              {site.evidenceAgainst.map((t: string, i: number) => <li key={i}>{t}</li>)}
            </ul>
          </div>
        </div>

        <SectionLabel right={<span className="mono-dim">local km grid · derived</span>}>Geometry &amp; metrics</SectionLabel>
        <div className="detail-facts crash-facts">
          <div>
            <span>{isPolygon ? (site.id === 'csiro-best' ? 'Zone centroid' : 'Centroid') : 'Published point'}</span>
            <strong>{coord(lat, lon)}</strong>
          </div>
          {publishedPoint && (
            <div>
              <span>Published point</span>
              <strong>{coord(publishedPoint[1], publishedPoint[0])}</strong>
            </div>
          )}
          <div>
            <span>Extent</span>
            <strong>
              {isPolygon && m.bounds
                ? `${Math.abs(m.bounds[3]).toFixed(2)}–${Math.abs(m.bounds[1]).toFixed(2)}°S · ${m.bounds[0].toFixed(2)}–${m.bounds[2].toFixed(2)}°E`
                : 'Point only — no area boundary published'}
            </strong>
          </div>
          <div>
            <span>Area</span>
            <strong>
              {m.areaKm2 != null
                ? `${Number(m.areaKm2).toLocaleString('en-US')} km²${m.residualKm2 != null && site.kind === 'derived gap' ? ' · unsearched' : ''}`
                : 'Not published as an area'}
            </strong>
          </div>
          <div>
            <span>Mapped search</span>
            <strong>{coverageText(site)}</strong>
          </div>
          <div>
            <span>7th-arc band</span>
            <strong>{m.inBand ? `Inside ±25 NM band · ${m.distArcKm.toFixed(1)} km from reference arc` : `Outside ±25 NM band · ${m.distArcKm.toFixed(1)} km from reference arc`}</strong>
          </div>
          <div>
            <span>FPR 2016 window</span>
            <strong>{m.inFprWindow ? 'Inside (32.5–36°S priority latitude range)' : 'Outside (32.5–36°S priority latitude range)'}</strong>
          </div>
          <div>
            <span>2025–27 envelope</span>
            <strong>{zoneText(site)}</strong>
          </div>
          <div>
            <span>Nearest estimate</span>
            <strong>
              {m.nearbyEstimates?.[0]
                ? `${m.nearbyEstimates[0].name} · ${m.nearbyEstimates[0].distanceKm.toLocaleString('en-US')} km`
                : '—'}
            </strong>
          </div>
        </div>

        <SectionLabel right={<span className="mono-dim">reanalysis · 00:19 UTC 8 Mar 2014</span>}>Conditions at this latitude</SectionLabel>
        <div className="crash-environment">
          <div>
            <span className="crash-env-icon"><Waves size={14} /></span>
            <div>
              <strong>{sea.hs_m} m significant wave height</strong>
              <p>{sea.waves}</p>
            </div>
          </div>
          <div>
            <span className="crash-env-icon"><Wind size={14} /></span>
            <div>
              <strong>Wind {sea.wind}</strong>
              <p>{sea.light}. Nearest ERA5 sea-state segment: {Math.abs(sea.segmentLat).toFixed(1)}°S.</p>
            </div>
          </div>
          <div>
            <span className="crash-env-icon"><Ruler size={14} /></span>
            <div>
              <strong>HYCOM surface flow {cur.speedMs} m/s · {String(Math.round(cur.dirDeg)).padStart(3, '0')}°</strong>
              <p>Nearest 1/12° cell ({Math.abs(cur.gridLat).toFixed(2)}°S {cur.gridLon.toFixed(2)}°E) is {cur.gridDistanceKm.toFixed(0)} km away. Model field, 8 Mar 2014 12:00 UTC — not a drifter track.</p>
            </div>
          </div>
          <p className="tiny-note">Sea state and currents describe conditions at the end of the flight, not the location of wreckage. ERA5 is a reanalysis and HYCOM is a model analysis.</p>
          <div className="inline-sources">
            <SourceLink refId="ERA5" />
            <SourceLink refId="HYCOM" />
          </div>
        </div>

        <div className="honesty-note amber">
          <MapPin size={14} />
          <p>
            <strong>Map reading.</strong> {isPolygon ? 'The coloured outline is a derived or published region. Its centre is a geometric centroid or stated point, not a located impact point.' : 'This is a published point estimate only. No boundary or radius was published, so the map shows a marker, not an area.'}
          </p>
        </div>

        <SectionLabel>Sources</SectionLabel>
        <div className="inline-sources">
          {(site.sources ?? []).map((id: string) => <SourceLink key={id} refId={id} />)}
        </div>

        <div className="tiny-source-note">
          <b>{site.confidence} · {conf.label}.</b> {conf.note} This is a chapter-specific candidate grade, not the atlas-wide evidence vocabulary and not a probability.
        </div>
      </div>
    </>
  );
}
