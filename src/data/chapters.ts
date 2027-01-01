import type { ChapterId, SearchProgramme } from '../types';

export interface ChapterMeta {
  id: ChapterId;
  label: string;
  number: string;
  eyebrow: string;
  title: string;
  blurb: string;
  howTo: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 'flight',
    label: 'Flight',
    number: '01',
    eyebrow: 'The known flight',
    title: 'Seven hours, thirty-seven minutes',
    blurb:
      'Every recorded position, transmission and silence from the departure gate at Kuala Lumpur to the final log-on over the Indian Ocean — played back against one clock.',
    howTo:
      'Press play or drag the timeline. Up to 18:22:12 UTC the marker follows recorded or traced positions. After that, no position exists: the aircraft icon stops and the satellite arcs take over.',
  },
  {
    id: 'signals',
    label: 'Signals',
    number: '02',
    eyebrow: 'The satellite evidence',
    title: 'Seven rings of possibility',
    blurb:
      'The aircraft’s satellite data unit kept answering. Each reply fixes how far the aircraft was from one geostationary satellite — a ring on the Earth. Nothing in the signal says where on the ring.',
    howTo:
      'Select any of the seven handshakes or the two unanswered calls. The highlighted curve is that instant’s BTO ring; the seventh, at 00:19:29 UTC, is the datum of every search since.',
  },
  {
    id: 'search',
    label: 'Search',
    number: '03',
    eyebrow: 'Twelve years of looking',
    title: 'What was searched — and what remains',
    blurb:
      'From a surface search across two oceans to a sonar survey of 120,000 km² of seabed and a still-open contract. Select a programme to see its footprint, its numbers and its sources.',
    howTo:
      'Blue is the ATSB-led sonar coverage (2014–17). Amber is Ocean Infinity’s traced 2018 coverage. Pink is the approximate 33–36°S, ±45 NM envelope around the 2025–27 target; the ~15,000 km² target inside it has not been published as a map. The dashed curves are the 7th arc and its ±25 NM band.',
  },
  {
    id: 'debris',
    label: 'Debris & drift',
    number: '04',
    eyebrow: 'What the ocean returned',
    title: 'Twenty-one pieces, one ocean',
    blurb:
      'The only physical evidence from MH370: confirmed parts and pieces assessed by Malaysia’s investigation team, carried thousands of kilometres by currents and wind. The same ocean currents are mapped from a reanalysis for 8 March 2014.',
    howTo:
      'Select a numbered find for its identification, location basis and photograph where available. Violet lines are example particle paths from an open drift model — never observed tracks. Green arrows are HYCOM surface currents.',
  },
  {
    id: 'aircraft',
    label: 'Aircraft',
    number: '05',
    eyebrow: 'The aircraft and the people',
    title: '9M-MRO and the 239 aboard',
    blurb:
      'A Boeing 777-2H6ER, 12 Malaysian crew and 227 passengers from 14 countries. What the official record says about the machine, the cabin, the cargo and those on board.',
    howTo:
      'Use the tabs to move from airframe to cabin, crew, passengers and cargo. Every figure is footnoted to the Malaysian factual record or Boeing’s type data.',
  },
  {
    id: 'chronology',
    label: 'Chronology',
    number: '06',
    eyebrow: 'The record over time',
    title: 'From disappearance to renewed search',
    blurb:
      'The public record, 2014–2027: the flight, the search, the investigations and the debris. Not every event has a location — click the pin where one exists.',
    howTo:
      'Filter by theme. Items with a map pin open the relevant chapter at that moment.',
  },
  {
    id: 'crash',
    label: 'Crash site',
    number: '07',
    eyebrow: 'Where could the wreckage be?',
    title: 'Candidates, not a confirmed find',
    blurb:
      'No wreckage has been found. Combining the 7th arc, official search coverage, unsearched gaps and published drift and flight models leaves eleven candidate regions — each graded by how it was derived, never by a probability.',
    howTo:
      'Select a candidate to frame it and see the calculation behind it. Amber outlines are unsearched gaps in the official 2016 priority window; violet are published estimates; grey are low-confidence or unverified. The white outline is the selected site; dashed green is the 2016 priority window. No site is confirmed.',
  },
];

export const CHAPTER_BY_ID: Record<ChapterId, ChapterMeta> = Object.fromEntries(
  CHAPTERS.map((c) => [c.id, c]),
) as Record<ChapterId, ChapterMeta>;

export interface LayerDef {
  id: string;
  label: string;
  sub?: string;
  evidence: 'recorded' | 'official' | 'derived' | 'traced' | 'modelled' | 'unverified';
  group: string;
}

export const LAYERS: LayerDef[] = [
  { id: 'planned-route', label: 'Filed flight plan', sub: 'Kuala Lumpur → Beijing, 14 waypoints', evidence: 'official', group: 'Flight' },
  { id: 'track', label: 'Recorded & traced track', sub: 'ACARS fixes, then radar track traced from DSTG Fig. 4.1', evidence: 'traced', group: 'Flight' },
  { id: 'waypoints', label: 'Waypoints & airports', sub: 'AIP Malaysia coordinates', evidence: 'official', group: 'Flight' },
  { id: 'radar-sites', label: 'Radar sites', sub: 'Sites that saw / did not see MH370 (approximate positions)', evidence: 'official', group: 'Flight' },
  { id: 'airspace', label: 'FIR & ADIZ boundaries', sub: 'Kuala Lumpur, Bangkok FIR and TADIZ', evidence: 'official', group: 'Flight' },
  { id: 'handshake-arcs', label: 'Handshake arcs 1–6', sub: 'BTO rings, computed from Inmarsat timing', evidence: 'derived', group: 'Signals' },
  { id: 'arc7', label: '7th arc + sea-level / UGIB variant', sub: 'The 00:19:29 UTC ring; the search datum', evidence: 'derived', group: 'Signals' },
  { id: 'band', label: '±25 NM band around 7th arc', sub: 'Contains 99% of DSTG end-point estimates (ATSB 2016)', evidence: 'official', group: 'Signals' },
  { id: 'inmarsat', label: 'Inmarsat-3 F1', sub: 'Sub-satellite point & drift, 16:30–00:20 UTC', evidence: 'derived', group: 'Signals' },
  { id: 'sea-state', label: 'Sea state on 7th arc, 00:19 UTC', sub: 'ERA5 significant wave height, wind, first light', evidence: 'modelled', group: 'Weather' },
  { id: 'cloud', label: 'Cloud over 7th arc, ~00:22 UTC', sub: 'MTSAT-2 infrared cloud fraction, ±50 km cells', evidence: 'modelled', group: 'Weather' },
  { id: 'search-atsb', label: 'ATSB sonar coverage 2014–17', sub: '>120,000 km², official simplified vector', evidence: 'official', group: 'Search' },
  { id: 'search-oi2018', label: 'Ocean Infinity coverage 2018', sub: 'Traced from Malaysian search-update maps', evidence: 'traced', group: 'Search' },
  { id: 'search-oi2025', label: 'Ocean Infinity target zone 2025–27', sub: 'Approximate ±45 NM band, 33–36°S; exact target not mapped', evidence: 'traced', group: 'Search' },
  { id: 'estimates', label: 'Published end-point estimates', sub: 'CSIRO, DSTG, Ulich et al., Blelly & Marchand', evidence: 'official', group: 'Search' },
  { id: 'pings', label: 'Acoustic detections, April 2014', sub: 'Ocean Shield towed pinger locator & Haixun 01', evidence: 'official', group: 'Search' },
  { id: 'debris', label: 'Assessed debris finds', sub: '19 located pieces; tier from Malaysian assessment', evidence: 'official', group: 'Debris & drift' },
  { id: 'excluded-debris', label: 'Examined, not attributed', sub: 'Parts assessed as not identifiable or ruled out', evidence: 'official', group: 'Debris & drift' },
  { id: 'drift', label: 'Model drift paths', sub: 'Typical particle paths to each find; OSCAR + MERRA-2', evidence: 'modelled', group: 'Debris & drift' },
  { id: 'currents', label: 'Surface currents, 8 Mar 2014', sub: 'HYCOM + NCODA reanalysis, 0 m, 12:00 UTC', evidence: 'modelled', group: 'Debris & drift' },
  { id: 'crash-sites', label: 'Candidate crash sites', sub: '11 derived or published regions, grades B–D', evidence: 'derived', group: 'Crash site' },
  { id: 'crash-priority', label: 'FPR 2016 priority window', sub: 'Derived: 7th-arc band clipped to 32.5–36°S', evidence: 'derived', group: 'Crash site' },
];

export const LAYER_BY_ID: Record<string, LayerDef> = Object.fromEntries(LAYERS.map((l) => [l.id, l]));

export const DEFAULT_LAYERS: Record<string, boolean> = {
  'planned-route': true,
  track: true,
  waypoints: true,
  'radar-sites': true,
  airspace: false,
  'handshake-arcs': true,
  arc7: true,
  band: false,
  inmarsat: true,
  'sea-state': false,
  cloud: false,
  'search-atsb': false,
  'search-oi2018': false,
  'search-oi2025': false,
  estimates: false,
  pings: false,
  debris: false,
  'excluded-debris': false,
  drift: false,
  currents: false,
  'crash-sites': false,
  'crash-priority': false,
};

export const LAYERS_BY_CHAPTER: Record<ChapterId, string[]> = {
  flight: ['planned-route', 'track', 'waypoints', 'radar-sites', 'airspace', 'handshake-arcs', 'arc7', 'inmarsat', 'search-atsb', 'estimates', 'sea-state', 'cloud'],
  signals: ['handshake-arcs', 'arc7', 'band', 'inmarsat', 'sea-state', 'cloud', 'estimates', 'inmarsat', 'track', 'waypoints', 'search-atsb', 'currents'],
  search: ['search-atsb', 'search-oi2018', 'search-oi2025', 'estimates', 'band', 'arc7', 'handshake-arcs', 'inmarsat', 'pings', 'sea-state', 'cloud', 'currents', 'track'],
  debris: ['debris', 'excluded-debris', 'drift', 'currents', 'arc7', 'band', 'estimates', 'search-atsb', 'search-oi2018', 'search-oi2025', 'sea-state', 'cloud', 'inmarsat'],
  aircraft: [],
  chronology: [],
  crash: ['crash-sites', 'crash-priority', 'arc7', 'band', 'search-atsb', 'search-oi2018', 'search-oi2025', 'estimates', 'sea-state', 'currents', 'cloud', 'pings', 'debris', 'drift'],
};

export const CHAPTER_DEFAULT_LAYERS: Record<ChapterId, Record<string, boolean>> = {
  flight: {
    ...DEFAULT_LAYERS,
    'handshake-arcs': true,
    arc7: true,
    inmarsat: true,
    estimates: false,
  },
  signals: {
    ...DEFAULT_LAYERS,
    'planned-route': false,
    track: false,
    waypoints: false,
    'radar-sites': false,
    'handshake-arcs': true,
    arc7: true,
    band: true,
    inmarsat: true,
    'sea-state': true,
    cloud: true,
    estimates: true,
  },
  search: {
    ...DEFAULT_LAYERS,
    'planned-route': false,
    track: false,
    waypoints: false,
    'radar-sites': false,
    'handshake-arcs': false,
    arc7: true,
    band: true,
    inmarsat: false,
    'search-atsb': true,
    'search-oi2018': true,
    'search-oi2025': true,
    estimates: true,
    pings: false,
    'sea-state': false,
    cloud: false,
  },
  debris: {
    ...DEFAULT_LAYERS,
    'planned-route': false,
    track: false,
    waypoints: false,
    'radar-sites': false,
    'handshake-arcs': false,
    arc7: true,
    band: true,
    inmarsat: false,
    'search-atsb': true,
    'search-oi2018': true,
    'search-oi2025': true,
    estimates: true,
    debris: true,
    drift: true,
    currents: true,
    'sea-state': false,
    cloud: false,
  },
  aircraft: {},
  chronology: {},
  crash: {
    ...DEFAULT_LAYERS,
    'planned-route': false,
    track: false,
    waypoints: false,
    'radar-sites': false,
    airspace: false,
    'handshake-arcs': false,
    arc7: true,
    band: true,
    inmarsat: false,
    'sea-state': false,
    cloud: false,
    'search-atsb': true,
    'search-oi2018': true,
    'search-oi2025': true,
    estimates: false,
    pings: false,
    debris: false,
    'excluded-debris': false,
    drift: false,
    currents: false,
    'crash-sites': true,
    'crash-priority': true,
  },
};

export const SEARCH_PROGRAMMES: SearchProgramme[] = [
  {
    id: 'surface',
    years: '8 Mar – 28 Apr 2014',
    name: 'Surface search',
    lead: 'Malaysia (initial) · AMSA for the southern Indian Ocean (from 17 Mar)',
    status: 'complete',
    statusLabel: 'Concluded · no wreckage',
    summary:
      'Aircraft and ships searched the Gulf of Thailand and South China Sea, then the Strait of Malacca and Andaman Sea once military radar showed the turn-back. On 17 March Australia took responsibility for a vast new surface search in the southern Indian Ocean.',
    stats: [
      { label: 'Duration', value: '52 days' },
      { label: 'Ocean surface searched', value: '≈4.5 million km²' },
      { label: 'Aircraft in the southern Indian Ocean', value: '29' },
      { label: 'Search flights there', value: '334' },
    ],
    detail:
      'The ATSB describes the surface search as covering “several million square kilometres”. It included satellite imagery analysis: objects spotted in imagery around 20–28 March 2014 could not be relocated and were not linked to MH370. The surface search was concluded on 28 April 2014. No debris from MH370 was found at sea during the surface search.',
    layers: [],
    focus: [[95, 0], [108, 11]],
    sources: ['ATSB2017', 'WIKI_TIMELINE'],
    accent: '#5cd7ff',
  },
  {
    id: 'acoustic',
    years: '2 Apr – 29 May 2014',
    name: 'Acoustic search & Bluefin-21',
    lead: 'AMSA / ATSB · Australian, US, UK, Chinese and Malaysian assets',
    status: 'complete',
    statusLabel: 'Area discounted · beacons not detected',
    summary:
      'Ships towing pinger locators and aircraft dropping sonobuoys listened for the 37.5 kHz underwater locator beacons on the flight recorders. After detections near 21°S in early April, the Bluefin-21 autonomous vehicle scanned the nearby seabed.',
    stats: [
      { label: 'Towed pinger locator', value: 'ADV Ocean Shield' },
      { label: 'Bluefin-21 missions', value: '30' },
      { label: 'Seabed scanned near detections', value: '860 km²' },
      { label: 'Water depth', value: '3,000–5,000 m' },
    ],
    detail:
      'Ocean Shield’s towed pinger locator recorded possible signals on 5 and 8 April 2014; Haixun 01 reported detections with a hand-held hydrophone on 4–5 April. None matched the nominal characteristics of the beacons (37.5 ± 1 kHz), though experts could not entirely rule out a damaged beacon. An oil slick found nearby contained neither jet fuel nor hydraulic fluid. By 29 May 2014 the ATSB said the vicinity of the acoustic detections could be discounted as the final location.',
    layers: ['pings'],
    focus: [[99, -26], [106, -19.5]],
    sources: ['ATSB2017', 'WIKI_TIMELINE'],
    accent: '#ff8a3d',
  },
  {
    id: 'underwater',
    years: '6 Oct 2014 – 17 Jan 2017',
    name: 'ATSB-led underwater search',
    lead: 'ATSB · JACC · Fugro · Go Phoenix · Malaysian and Chinese support',
    status: 'complete',
    statusLabel: 'Suspended · area eliminated to high confidence',
    summary:
      'The largest underwater search of its kind: bathymetry mapping followed by deep-tow side-scan sonar, synthetic aperture sonar and AUV infill along the 7th arc, about 1,800 km south-west of Perth.',
    stats: [
      { label: 'Search duration', value: '1,046 days' },
      { label: 'High-resolution sonar', value: '>120,000 km²' },
      { label: 'Seafloor mapped', value: '710,000 km²' },
      { label: 'Sonar contacts investigated', value: '82 of 661' },
    ],
    detail:
      'The underwater search began in October 2014 with a 60,000 km² priority area. In April 2015 the tripartite governments agreed to double it to 120,000 km². Four shipwrecks were found. The search was suspended on 17 January 2017 after the area was searched with high confidence. The ATSB’s First Principles Review (December 2016) had identified a remaining area of less than 25,000 km² north of the searched zone as having the highest likelihood of containing MH370; it lay between roughly 32.5°S and 36°S within 25 NM of the 7th arc.',
    layers: ['search-atsb', 'estimates', 'arc7', 'band'],
    focus: [[84, -40.5], [100, -28.5]],
    sources: ['ATSB2017', 'ATSB2016FPR', 'GEOSCIENCE', 'CSIRO2017'],
    accent: '#5cd7ff',
  },
  {
    id: 'oi2018',
    years: '22 Jan – 29 May 2018',
    name: 'Ocean Infinity 2018',
    lead: 'Ocean Infinity · vessel Seabed Constructor · Government of Malaysia',
    status: 'complete',
    statusLabel: 'Concluded · no find',
    summary:
      'A private “no find, no fee” search that shifted north of the ATSB’s 120,000 km² box, covering the First Principles Review’s high-priority area and other sites along the arc.',
    stats: [
      { label: 'Contract', value: '“No find, no fee”' },
      { label: 'Reported area covered', value: '>112,000 km²' },
      { label: 'Sites', value: '4 search sites' },
      { label: 'Outcome', value: 'No wreckage located' },
    ],
    detail:
      'Ocean Infinity began searching on 22 January 2018 and completed the effort on 29 May 2018. The Malaysian Ministry of Transport reports that the search covered an area in excess of 112,000 km². The amber areas here are traced from the Malaysian weekly search-update maps (coverage as of 27 May 2018); the north end of Site 4 had not yet been mapped on the last published update. Data from the search was later donated to the Nippon Foundation–GEBCO Seabed 2030 Project.',
    layers: ['search-oi2018', 'estimates', 'arc7', 'band'],
    focus: [[84, -40.5], [100, -26.5]],
    sources: ['SIR', 'MOT20260306', 'OPENMAP', 'GEOSCIENCE'],
    accent: '#ffb454',
  },
  {
    id: 'oi2025',
    years: '2025 – present',
    name: 'Ocean Infinity 2025–2027',
    lead: 'Ocean Infinity (UK) · Government of Malaysia · Armada 78 06 → Armada 86 05',
    status: 'ongoing',
    statusLabel: 'Search resumed 6 Dec 2026 · contract to 30 Jun 2027',
    summary:
      'A third Ocean Infinity campaign focused on a roughly 15,000 km² target area along the 7th arc between 33°S and 36°S. After two phases in 2025–26 and a weather suspension, the search resumed in December 2026.',
    stats: [
      { label: 'Target area approved', value: '≈15,000 km²' },
      { label: 'Surveyed by 23 Jan 2026', value: '≈7,571 km²' },
      { label: 'Operational search days', value: '28 (two phases)' },
      { label: 'Remaining under contract', value: '≈7,428.54 km²' },
    ],
    detail:
      'Phase 1 ran 25–28 March 2025; Phase 2 ran 31 December 2025 – 23 January 2026. On 8 March 2026 Malaysia’s Air Accident Investigation Bureau said the 28 operational days had surveyed about 7,571 km² with no findings confirming the wreckage. On 26 June 2026 the Cabinet agreed to extend the agreement for twelve months, from 1 July 2026 to 30 June 2027, for the remaining area. The search resumed on 6 December 2026 with the vessel Armada 86-05, to be conducted intermittently over a cumulative 60 days. As of 1 January 2027 no discovery had been announced. The pink zone is a drawn approximation (±45 NM about the 7th arc between 33°S and 36°S); the exact target and the 2025–26 survey lines have not been published as a map.',
    layers: ['search-oi2025', 'estimates', 'arc7', 'band'],
    focus: [[87.5, -36.5], [99, -32.2]],
    sources: ['MOT20260306', 'OI2026', 'MOT20260629', 'MOT20251207', 'AP20261207', 'MOT20251203', 'BBC20261207', 'OPENMAP'],
    accent: '#ff7ea2',
  },
];

export const PROGRAMME_BY_ID: Record<string, SearchProgramme> = Object.fromEntries(
  SEARCH_PROGRAMMES.map((p) => [p.id, p]),
);

export const BASEMAPS = [
  { id: 'satellite', label: 'Blue Marble', sub: 'NASA bathymetry + land' },
  { id: 'relief', label: 'Seabed relief', sub: 'GEBCO · OpenFreeMap' },
  { id: 'night', label: 'Night chart', sub: 'OpenFreeMap · minimal' },
] as const;
