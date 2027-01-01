import { Anchor, ArrowUpRight, CheckCircle2, Clock4, Loader2, Search as SearchIcon, Waves } from 'lucide-react';
import type { SearchProgramme } from '../types';
import { CHAPTER_BY_ID, SEARCH_PROGRAMMES } from '../data/chapters';
import { SourceLink } from './ui';

interface SearchPanelProps {
  selectedId: string;
  onSelect: (p: SearchProgramme) => void;
  expandedId: string | null;
  onExpand: (id: string | null) => void;
}

export default function SearchPanel({ selectedId, onSelect, expandedId, onExpand }: SearchPanelProps) {
  const meta = CHAPTER_BY_ID.search;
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
            <div><strong>1,046</strong><span>days, first search</span></div>
            <div><strong>&gt;120k</strong><span>km² sonar searched</span></div>
            <div><strong>710k</strong><span>km² seafloor mapped</span></div>
          </div>
        </div>

        <div className="howto">
          <SearchIcon size={13} />
          <span>{meta.howTo}</span>
        </div>

        <div className="ongoing-banner">
          <div className="ongoing-top">
            <span className="live-dot" />
            <strong>Search open · resumed 6 December 2026</strong>
          </div>
          <p>
            Ocean Infinity’s vessel <em>Armada 86-05</em> is searching intermittently for a cumulative 60 days. The contract runs to <strong>30 June 2027</strong>. No discovery had been announced as of <strong>1 January 2027</strong>.
          </p>
          <div className="inline-sources">
            <SourceLink refId="MOT20251207" label="MOT, 7 Dec 2026" />
            <SourceLink refId="AP20261207" label="AP, 7 Dec 2026" />
          </div>
        </div>

        <div className="section-title-row">
          <span>Search programmes</span>
          <span className="mono-dim">select to map</span>
        </div>

        <div className="programme-list">
          {SEARCH_PROGRAMMES.map((p) => {
            const isSelected = p.id === selectedId;
            const isExpanded = p.id === expandedId;
            return (
              <article key={p.id} className={`programme-card ${isSelected ? 'selected' : ''}`} style={{ ['--accent' as any]: p.accent }}>
                <button className="programme-head" onClick={() => onSelect(p)}>
                  <span className="programme-rail" style={{ background: p.accent }} />
                  <span className="programme-head-body">
                    <span className="programme-years">
                      {p.years}
                      {p.status === 'ongoing' ? <span className="status-pill ongoing"><Loader2 size={10} className="spin" /> Ongoing</span> : <span className="status-pill"><CheckCircle2 size={10} /> Closed</span>}
                    </span>
                    <span className="programme-name">{p.name}</span>
                    <span className="programme-lead">{p.lead}</span>
                  </span>
                </button>
                <div className="programme-summary">
                  <p>{p.summary}</p>
                  <div className="programme-stats">
                    {p.stats.map((s) => (
                      <div key={s.label}>
                        <strong>{s.value}</strong>
                        <span>{s.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="programme-foot">
                    <span className="programme-status" style={{ color: p.status === 'ongoing' ? '#7ff0cd' : '#a8b8c5' }}>{p.statusLabel}</span>
                    <button className="text-btn" onClick={() => onExpand(isExpanded ? null : p.id)}>
                      {isExpanded ? 'Hide detail' : 'Detail & sources'} <ArrowUpRight size={12} />
                    </button>
                  </div>
                  {isExpanded && (
                    <div className="programme-detail">
                      <p>{p.detail}</p>
                      <div className="inline-sources">
                        {p.sources.map((s) => <SourceLink key={s} refId={s} />)}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="search-uncertainty card">
          <div className="card-kicker"><Waves size={13} /> Where is the aircraft?</div>
          <h3>Four lines of evidence, not one answer</h3>
          <p>
            The satellite data fixes the 7th arc and favours the southern Indian Ocean. Within that, different methods put the most likely end point in different places: the DSTG Bayesian analysis favours roughly 33–39°S; the ATSB’s 2016 review focused on 32.5–36°S; CSIRO’s drift study names 35.6°S 92.8°E.
          </p>
          <div className="estimate-bars">
            <div><span>DSTG / ATSB search band</span><i style={{ width: '58%', background: '#5cd7ff' }} /><b>≈33–39°S</b></div>
            <div><span>CSIRO drift estimate</span><i style={{ width: '32%', background: '#84e39b' }} /><b>35.6°S</b></div>
            <div><span>Ulich et al. (independent)</span><i style={{ width: '38%', background: '#b39bff' }} /><b>34.23°S</b></div>
            <div><span>Nesterov drift (independent)</span><i style={{ width: '12%', background: '#ff8a3d' }} /><b>25.5–30.5°S</b></div>
          </div>
          <p className="tiny-note">
            Bars are schematic positions along the 7th arc, not probabilities. The independent Nesterov study and the open drift model disagree with CSIRO; the official 2025–27 target zone (33–36°S) sits inside the satellite-derived band.
          </p>
          <div className="inline-sources">
            <SourceLink refId="ATSB2016FPR" />
            <SourceLink refId="CSIRO2017" />
            <SourceLink refId="DSTG2016" />
            <SourceLink refId="NESTEROV2018" />
            <SourceLink refId="ULICH2020" />
            <SourceLink refId="BLELLY2023" />
          </div>
        </div>

        <div className="search-uncertainty card">
          <div className="card-kicker"><Anchor size={13} /> What was actually covered?</div>
          <p>
            The blue ATSB layer is official simplified sonar coverage: more than 120,000 km² searched to high confidence. The amber 2018 layer is traced from Malaysian update maps (coverage to 27 May 2018; the north of Site 4 had not yet been mapped on the last update). Ocean Infinity has mapped more than 140,000 km² of seafloor since 2018, but no map of the 2025–26 survey lines has been published — only the total area, about 7,571 km².
          </p>
          <div className="inline-sources">
            <SourceLink refId="GEOSCIENCE" />
            <SourceLink refId="OPENMAP" />
            <SourceLink refId="OI2026" />
          </div>
        </div>

        <div className="search-milestones card compact">
          <div className="card-kicker"><Clock4 size={13} /> Search at a glance</div>
          <ul className="mini-milestones">
            <li><b>2014</b><span>Surface search; acoustic detections; Bluefin-21; underwater sonar begins in October.</span></li>
            <li><b>2015</b><span>Area doubled to 120,000 km²; first debris found on Réunion in July.</span></li>
            <li><b>2016–17</b><span>Debris confirmed; First Principles Review; search suspended 17 Jan 2017.</span></li>
            <li><b>2018</b><span>Ocean Infinity surveys &gt;112,000 km²; no find.</span></li>
            <li><b>2025–27</b><span>New 15,000 km² target; 7,571 km² surveyed; contract extended to 30 Jun 2027; search resumed 6 Dec 2026.</span></li>
          </ul>
        </div>

        <div className="search-milestones card compact">
          <div className="card-kicker"><SearchIcon size={13} /> Other lines examined — and how they are weighted here</div>
          <ul className="plain-list">
            <li><b>Flight simulator:</b> partial data from a 2 February 2014 session on the captain’s home simulator showed a simulated track into the southern Indian Ocean. It flew about 4,200 NM — farther than MH370 could with its fuel — and was not consistent with the satellite-derived tracks. The ATSB used it only to consider end-of-flight scenarios.</li>
            <li><b>Satellite imagery:</b> a re-analysis of 23 March 2014 imagery near the 7th arc found objects that might be debris. CSIRO’s drift estimate is conditional on those objects; no object has been identified.</li>
            <li><b>Hydroacoustics:</b> low-frequency acoustic, hydrophone and seismic records were analysed; none gave a confirmed impact location or time.</li>
            <li><b>WSPR radio-propagation claims:</b> the ATSB stated in 2022 that WSPR analysis did not provide sufficient evidence to determine a location. Such claims are not used as evidence in this atlas.</li>
          </ul>
          <div className="inline-sources">
            <SourceLink refId="ATSB2017" label="ATSB 2017 · other considerations & appendices" />
            <SourceLink refId="CSIRO2017" />
            <SourceLink refId="ATSB2022" />
          </div>
        </div>
      </div>
      <div className="panel-foot">
        <span className="pulse-dot amber" />
        Click a programme to frame its footprint on the map
      </div>
    </div>
  );
}
