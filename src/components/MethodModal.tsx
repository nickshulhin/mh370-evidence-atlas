import { useEffect } from 'react';
import { X, MousePointerClick, PlayCircle, Layers3, ShieldCheck, AlertTriangle } from 'lucide-react';
import { EVIDENCE_LEVELS } from '../data/references';

interface MethodModalProps {
  open: boolean;
  onClose: () => void;
}

export default function MethodModal({ open, onClose }: MethodModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="modal-layer" role="dialog" aria-modal="true" aria-label="How to read this map">
      <div className="modal-scrim" onClick={onClose} />
      <section className="method-modal">
        <button className="modal-close icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        <div className="eyebrow">Method &amp; uncertainty</div>
        <h2>What is known, what is inferred, and what is unknown</h2>
        <p className="method-lead">
          MH370 is a case defined by missing data. A map can easily make the missing look certain. This atlas is built the other way round: recorded facts, official findings, calculations, traces and models are kept distinct — and the gaps stay visible.
        </p>

        <div className="method-grid">
          <div className="method-card">
            <h3><ShieldCheck size={17} /> Six evidence types</h3>
            <div className="evidence-legend">
              {EVIDENCE_LEVELS.map((e) => (
                <div key={e.id}>
                  <span className="ev-pill" style={{ color: e.color, borderColor: `${e.color}55`, background: `${e.color}12` }}>
                    <i style={{ background: e.color }} /> {e.label}
                  </span>
                  <p>{e.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="method-card">
            <h3><PlayCircle size={17} /> Reading the flight playback</h3>
            <p>
              The timeline spans <strong>16:20 UTC on 7 March 2014</strong> to <strong>01:30 UTC on 8 March</strong>. Before 18:22:12 UTC the aircraft marker follows published ACARS fixes or a radar track traced from DSTG Figure 4.1; between fixes its position is interpolated and labelled as such.
            </p>
            <p>
              After 18:22:12 UTC there is <strong>no position at all</strong>. The marker disappears. Playback then highlights the BTO arc for the most recent handshake, with the latest recorded event and the aircraft state shown beside it. A missing speed, heading or altitude is shown as “not published”.
            </p>
            <p>
              Use <kbd>Space</kbd> to play or pause, <kbd>←</kbd> / <kbd>→</kbd> for previous/next recorded event, and the clock toggle for UTC or Malaysia Time (UTC+8, marked MYT).
            </p>
          </div>

          <div className="method-card">
            <h3><MousePointerClick size={17} /> The layers</h3>
            <p>
              <strong>Flight:</strong> filed route, recorded/traced track, waypoints, radar sites, airspace. <strong>Signals:</strong> the seven handshake arcs, the 7th arc, the ±25 NM band, Inmarsat-3 F1, sea state and cloud. <strong>Search:</strong> ATSB sonar coverage, Ocean Infinity 2018 coverage, the approximate 2025–27 zone, estimates and acoustic detections. <strong>Debris &amp; drift:</strong> assessed finds, example model drift paths and HYCOM surface currents for 8 March 2014. <strong>Crash site:</strong> candidate regions, the derived 2016 priority-window outline, mapped coverage and published estimates.
            </p>
            <p>
              Click any mapped area, debris marker, radar site, pings or weather segment to open its source card. The Layers panel resets to the current chapter’s defaults.
            </p>
          </div>

          <div className="method-card">
            <h3><ShieldCheck size={17} /> Crash-site candidates</h3>
            <p>
              No confirmed crash site exists, so <strong>grade A is empty</strong>. The eleven candidates use four chapter-specific grades: <strong>B · Official priority</strong> — mapped gaps inside the 2016 First Principles Review window (32.5–36°S within ±25 NM) and the approximate 2025–27 target zone; <strong>C · Published estimate</strong> — named drift or flight-model estimates, conditional or largely searched; <strong>D · Low confidence / unverified</strong> — outside the priority window or outside the ±25 NM band.
            </p>
            <p>
              The priority gaps are computed by set subtraction: (7th-arc ±25 NM band ∩ 32.5–36°S) − (mapped ATSB 2014–17 coverage ∪ traced Ocean Infinity 2018 coverage). Areas and distances use a local km grid. <strong>No probability density, bathymetry or sonar detection-probability weighting is used.</strong>
            </p>
          </div>

          <div className="method-card">
            <h3><AlertTriangle size={17} /> Known limits and disagreements</h3>
            <ul className="limit-list">
              <li><b>Radar positions are not public.</b> The post-IGARI line is traced from a published figure to roughly 2–3 km, with times estimated to about ±1–2 minutes after the last continuous radar data.</li>
              <li><b>“Middle of the 7th arc” is not a position.</b> Every handshake fixes a ring, not a point. The BFO narrows it to a southern track; published end-point estimates still range from about 25.5°S to 39.5°S along the arc.</li>
              <li><b>Weather and ocean currents are reanalyses.</b> ERA5 and HYCOM describe model fields for the hour/date, not instruments on the aircraft. Cloud summaries mix satellite infrared, polar-pass cloud masks and a model.</li>
              <li><b>Drift models disagree.</b> CSIRO’s official study (with measured flaperon drift, satellite imagery and the 2014 surface search) favours ≈35.6°S; open models using the finds alone and tests on real buoys pull north. No drift result is treated here as a location.</li>
              <li><b>Search coverage is not uniform.</b> The blue 2014–17 layer is simplified official coverage at high confidence; the 2018 layer is traced from progress maps and had gaps; the 2025–26 footprint has never been published as a map, only as an area (≈7,571 km²). Small data holidays or mapping-edge gaps may appear as residuals in the crash-site chapter.</li>
              <li><b>Candidate grades are not probabilities.</b> They describe provenance, consistency with official constraints and search outcome. No candidate is a confirmed site, and the 2025–27 target area itself is unmapped.</li>
              <li><b>Some sources conflict.</b> Timestamps differ by seconds to minutes (e.g. the second unanswered call: 23:13:58 in the SIR/ATSB, 23:14:03 in Ashton et al., 23:15:58 in DSTG). Where it matters, details give the variant used.</li>
              <li><b>Passenger names and per-person details are not shown.</b> The public record gives counts, nationalities and (in the official seating diagrams) seat rows; this atlas does not reproduce the seating chart or personal data.</li>
            </ul>
          </div>
        </div>

        <div className="method-foot">
          <div><Layers3 size={14} /> Data current to <strong>1 January 2027</strong>. The December 2026 search phase is ongoing; no find had been announced at that date.</div>
          <div>Questions of cause are left to the official investigations. This atlas maps evidence, not theories.</div>
        </div>
      </section>
    </div>
  );
}
