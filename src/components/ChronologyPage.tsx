import { useMemo, useState } from 'react';
import { ArrowUpRight, Filter, MapPin } from 'lucide-react';
import type { ChronologyItem } from '../types';
import { CHRONOLOGY } from '../data/chronology';
import { CHAPTER_BY_ID } from '../data/chapters';
import { SourceLink } from './ui';

interface ChronologyPageProps {
  onOpenItem: (item: ChronologyItem) => void;
}

const CATS = ['All', 'Flight', 'Search', 'Investigation', 'Debris', 'Policy'] as const;
const CAT_COLOR: Record<string, string> = {
  Flight: '#ffb454',
  Search: '#5cd7ff',
  Investigation: '#b39bff',
  Debris: '#84e39b',
  Policy: '#ff7ea2',
};

export default function ChronologyPage({ onOpenItem }: ChronologyPageProps) {
  const meta = CHAPTER_BY_ID.chronology;
  const [cat, setCat] = useState<(typeof CATS)[number]>('All');
  const counts = useMemo(() => {
    const c: Record<string, number> = { All: CHRONOLOGY.length };
    for (const i of CHRONOLOGY) c[i.category] = (c[i.category] ?? 0) + 1;
    return c;
  }, []);
  const filtered = useMemo(() => CHRONOLOGY.filter((c) => cat === 'All' || c.category === cat), [cat]);
  const byYear = useMemo(() => {
    const groups: { year: string; items: ChronologyItem[] }[] = [];
    for (const item of filtered) {
      const year = item.date.slice(0, 4);
      let g = groups.find((x) => x.year === year);
      if (!g) { g = { year, items: [] }; groups.push(g); }
      g.items.push(item);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="chronology-page">
      <div className="chronology-hero">
        <div className="eyebrow"><span className="eyebrow-num">{meta.number}</span>{meta.eyebrow}</div>
        <h1>From disappearance <em>to renewed search</em></h1>
        <p>{meta.blurb}</p>
        <div className="chronology-stats">
          <div><strong>{CHRONOLOGY.length}</strong><span>sourced entries</span></div>
          <div><strong>2014 → 2027</strong><span>thirteen years</span></div>
          <div><strong>6</strong><span>themes</span></div>
          <div><strong>1 Jan 2027</strong><span>data current to</span></div>
        </div>
      </div>

      <div className="chronology-filter">
        <span className="filter-label"><Filter size={13} /> Filter</span>
        {CATS.map((c) => (
          <button key={c} className={`filter-chip ${cat === c ? 'active' : ''}`} onClick={() => setCat(c)}>
            {c} <span>{counts[c] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="chronology-list">
        {byYear.map((g) => (
          <section key={g.year} className="chron-year">
            <div className="chron-year-label">
              <span>{g.year}</span>
              <i />
            </div>
            <div className="chron-year-items">
              {g.items.map((item, i) => {
                const color = CAT_COLOR[item.category] ?? '#9fb0bd';
                return (
                  <article key={`${item.date}-${i}`} className="chron-card" style={{ ['--cat' as any]: color }}>
                    <div className="chron-card-top">
                      <span className="chron-cat" style={{ color, borderColor: `${color}44`, background: `${color}10` }}>{item.category}</span>
                      <span className="chron-date">{item.dateLabel}</span>
                    </div>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                    <div className="chron-card-foot">
                      <div className="chron-sources">
                        {item.refs.map((r) => <SourceLink key={r} refId={r} />)}
                      </div>
                      {item.chapter && (
                        <button className="text-btn map-link" onClick={() => onOpenItem(item)}>
                          {item.location ? <MapPin size={12} /> : null} Open on map <ArrowUpRight size={12} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <div className="chronology-foot">
        <span className="pulse-dot amber" />
        The record is still live: Malaysia’s contract with Ocean Infinity runs to 30 June 2027 and the December 2026 search phase was ongoing on the date this atlas was compiled.
      </div>
    </div>
  );
}
