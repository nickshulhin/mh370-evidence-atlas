import { ExternalLink, BookOpen } from 'lucide-react';
import { REF_BY_ID } from '../data/references';
import { EVIDENCE_COLOR, EVIDENCE_LABEL, type EvidenceLevel } from '../lib/evidence';

export function EvidenceBadge({
  level,
  label,
  title,
}: {
  level: EvidenceLevel;
  label?: string;
  title?: string;
}) {
  const color = EVIDENCE_COLOR[level];
  return (
    <span
      className="evidence-badge"
      style={{ color, borderColor: `${color}55`, background: `${color}12` }}
      title={title ?? `Evidence type: ${EVIDENCE_LABEL[level]}`}
    >
      <span className="evidence-dot" style={{ background: color }} />
      {label ?? EVIDENCE_LABEL[level]}
    </span>
  );
}

export function SourceLink({
  refId,
  page,
  label,
  className = '',
}: {
  refId: string;
  page?: string;
  label?: string;
  className?: string;
}) {
  const ref = REF_BY_ID[refId];
  if (!ref) return null;
  return (
    <a
      className={`source-link ${className}`}
      href={ref.url}
      target="_blank"
      rel="noopener noreferrer"
      title={`${ref.title} — ${ref.publisher} (${ref.date})`}
    >
      <BookOpen size={12} strokeWidth={1.8} />
      <span>
        {label ?? ref.short}
        {page ? ` · ${page}` : ''}
      </span>
      <ExternalLink size={11} strokeWidth={1.8} className="source-ext" />
    </a>
  );
}

export function SectionLabel({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="section-label">
      <span>{children}</span>
      {right ? <span className="section-label-right">{right}</span> : null}
    </div>
  );
}

export function TierBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = {
    confirmed: '#ffb454',
    'almost certain': '#ffd166',
    'highly likely': '#8fe3c0',
    likely: '#9cc7ff',
  };
  const c = colors[tier] ?? '#9fb0bd';
  return (
    <span className="tier-badge" style={{ color: c, borderColor: `${c}55`, background: `${c}10` }}>
      {tier}
    </span>
  );
}

export function formatCoord(lat: number | null, lon: number | null, digits = 2): string {
  if (lat == null || lon == null) return 'Location not published';
  return `${Math.abs(lat).toFixed(digits)}°${lat >= 0 ? 'N' : 'S'}  ${Math.abs(lon).toFixed(digits)}°${lon >= 0 ? 'E' : 'W'}`;
}

export function firstUrlInSource(s: string): string | null {
  const m = s.match(/https?:\/\/[^\s)]+/);
  return m ? m[0] : null;
}

export function shortSourceLabel(s: string): string {
  if (s.includes('Safety Investigation Report')) return 'Malaysian Safety Investigation Report (2018)';
  if (s.includes('Operational Search for MH370')) return 'ATSB Operational Search final report (2017)';
  if (s.includes('Definition of Underwater Search Areas')) return 'ATSB Definition of Underwater Search Areas (2015)';
  if (s.includes('Radiotelephony Transcript')) return 'MAS 370 pilot–ATC transcript (released 2014)';
  if (s.includes('First Principles Review')) return 'ATSB First Principles Review (2016)';
  if (s.includes('Ashton')) return 'Ashton et al., The Search for MH370 (2015)';
  return s.split(',')[0];
}
