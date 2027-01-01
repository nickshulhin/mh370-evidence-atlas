import type { ChronologyItem } from '../types';

/**
 * Public-record chronology. Every item carries at least one reference id from
 * references.ts. Times are UTC unless the label says otherwise.
 */
const CHRONOLOGY_UNSORTED: ChronologyItem[] = [
  {
    date: '2014-03-07T16:42:00Z',
    dateLabel: '7 Mar 2014 · 16:42 UTC',
    category: 'Flight',
    title: 'MH370 departs Kuala Lumpur',
    detail:
      'Boeing 777-2H6ER 9M-MRO, carrying 227 passengers and 12 crew, takes off from runway 32R at Kuala Lumpur International Airport bound for Beijing. Last ACARS position report: 17:07:29 UTC.',
    refs: ['SIR', 'ATSB2017'],
    location: [101.71, 2.7456],
    zoom: 6.8,
    chapter: 'flight',
    eventId: 'E03',
  },
  {
    date: '2014-03-07T17:19:30Z',
    dateLabel: '7 Mar 2014 · 17:19:30 UTC',
    category: 'Flight',
    title: 'Last radio call: “Good night. Malaysian Three Seven Zero.”',
    detail:
      'Kuala Lumpur instructs the crew to contact Ho Chi Minh on 120.9 MHz. The captain acknowledges. Less than two minutes later the transponder symbol disappears from secondary radar near IGARI.',
    refs: ['SIR', 'ATSB2017'],
    location: [103.5174, 6.8101],
    zoom: 7.1,
    chapter: 'flight',
    eventId: 'E12',
  },
  {
    date: '2014-03-07T18:22:12Z',
    dateLabel: '7 Mar 2014 · 18:22:12 UTC',
    category: 'Flight',
    title: 'Last military radar position, north-west of Penang',
    detail:
      'Primary radar tracks the aircraft back across the Malay Peninsula and north-west along airway N571. The last position is about 10 NM beyond waypoint MEKAR; the SATCOM log-on follows at 18:25:27 UTC.',
    refs: ['SIR', 'ATSB2017', 'DSTG2016'],
    location: [96.3408, 6.5777],
    zoom: 6.6,
    chapter: 'flight',
    eventId: 'E32',
  },
  {
    date: '2014-03-07T18:25:27Z',
    dateLabel: '7 Mar 2014 · 18:25:27 UTC',
    category: 'Flight',
    title: 'Satellite data unit logs on again',
    detail:
      'About three minutes after the last radar return, the aircraft initiates a SATCOM log-on through Inmarsat-3 F1 to the Perth ground station. This is handshake 1 / BTO arc 1.',
    refs: ['ATSB2017', 'ASHTON2015'],
    chapter: 'flight',
    eventId: 'E33',
  },
  {
    date: '2014-03-07T22:32:00Z',
    dateLabel: '7 Mar 2014 · 22:32 UTC',
    category: 'Search',
    title: 'Distress phase formally declared',
    detail:
      'Malaysian air traffic control declares DETRESFA — about four hours after the aircraft should have been missed. The final satellite transmissions are still more than an hour away.',
    refs: ['SIR', 'ATSB2017'],
    chapter: 'flight',
    eventId: 'E41',
  },
  {
    date: '2014-03-08T00:19:29Z',
    dateLabel: '8 Mar 2014 · 00:19:29 UTC',
    category: 'Flight',
    title: 'Final log-on request — the 7th arc',
    detail:
      'An aircraft-initiated log-on with no flight ID, eight seconds before the last transmission ever received. Investigators assess it as the SDU powering up after fuel exhaustion; the aircraft probably impacted the ocean close to this time.',
    refs: ['SIR', 'ATSB2017', 'ASHTON2015', 'DSTG2016'],
    chapter: 'signals',
    eventId: 'E46',
  },
  {
    date: '2014-03-08T01:15:56Z',
    dateLabel: '8 Mar 2014 · 01:15:56 UTC',
    category: 'Flight',
    title: 'Ground station interrogates. No reply.',
    detail:
      'The Perth ground station sends log-on interrogations at 01:15:56, 01:16:06 and 01:16:15 UTC. There is no response. The aircraft’s ability to communicate ended between 00:19:37 and 01:15:56 UTC.',
    refs: ['ATSB2017', 'SIR'],
    chapter: 'flight',
    eventId: 'E48',
  },
  {
    date: '2014-03-07T21:30:00Z',
    dateLabel: '7 Mar 2014 · 21:30 UTC (05:30 MYT)',
    category: 'Search',
    title: 'Search and rescue activated; airline confirms contact lost',
    detail:
      'At 05:30 MYT the Aeronautical Rescue Coordination Centre at the Kuala Lumpur Area Control Centre is activated and search and rescue begins in the South China Sea and Gulf of Thailand. At 07:24 MYT (23:24 UTC) Malaysia Airlines states that contact with MH370 has been lost and a search is under way.',
    refs: ['WIKI_TIMELINE', 'SIR'],
    location: [104.2, 7.0],
    zoom: 5.6,
    chapter: 'search',
  },
  {
    date: '2014-03-09T12:00:00Z',
    dateLabel: '9–10 Mar 2014',
    category: 'Flight',
    title: 'Military radar reveals the turn-back',
    detail:
      'The Royal Malaysian Air Force reviews its radar recordings and finds an unidentified aircraft crossing the Malay Peninsula and leaving coverage over the Andaman Sea at 18:22:12 UTC on 7 March. Inmarsat staff begin examining their SATCOM logs.',
    refs: ['WIKI_TIMELINE', 'ATSB2017'],
  },
  {
    date: '2014-03-15T10:00:00Z',
    dateLabel: '15 Mar 2014',
    category: 'Flight',
    title: 'Two satellite corridors announced',
    detail:
      'Prime Minister Najib Razak confirms the aircraft remained in contact with a satellite network for hours after disappearing and that the last signal lay on one of two arcs: a northern corridor towards Central Asia, or a southern corridor into the Indian Ocean. The search shifts away from the South China Sea.',
    refs: ['WIKI_TIMELINE', 'ATSB2017'],
  },
  {
    date: '2014-03-14T00:00:00Z',
    dateLabel: '14 Mar 2014',
    category: 'Policy',
    title: 'Malaysia Airlines retires the MH370 flight number',
    detail:
      'The airline replaces the MH370/MH371 flight number pair with MH318/MH319 — a common practice after a fatal incident. The Kuala Lumpur–Beijing route continues under the new number.',
    refs: ['WIKI_TIMELINE', 'WIKI'],
  },
  {
    date: '2014-04-01T00:00:00Z',
    dateLabel: '1 Apr 2014',
    category: 'Policy',
    title: 'Industry task force on aircraft tracking announced',
    detail:
      'The International Air Transport Association announces a task group to improve aircraft tracking so that another disappearance of this kind cannot happen unnoticed.',
    refs: ['WIKI_TIMELINE'],
  },
  {
    date: '2014-05-12T00:00:00Z',
    dateLabel: '12 May 2014',
    category: 'Policy',
    title: 'Inmarsat offers free basic position reporting',
    detail:
      'Inmarsat announces it will provide free ADS position reporting at 15-minute intervals to all aircraft equipped with its Classic Aero system — the system installed on MH370.',
    refs: ['ATSB2017'],
  },
  {
    date: '2014-03-17T00:00:00Z',
    dateLabel: '17 Mar 2014',
    category: 'Search',
    title: 'Australia assumes responsibility for the southern search',
    detail:
      'At Malaysia’s request, AMSA begins coordinating search and rescue in the southern Indian Ocean. The first Australian aerial search flies on 18 March, about 2,500 km south-west of Perth.',
    refs: ['ATSB2017', 'WIKI_TIMELINE'],
    location: [91.0, -42.0],
    zoom: 4.0,
    chapter: 'search',
  },
  {
    date: '2014-03-20T00:00:00Z',
    dateLabel: '18–28 Mar 2014',
    category: 'Search',
    title: 'Satellite-image “objects” and a moving search area',
    detail:
      'Possible objects reported in commercial and government satellite imagery between roughly 44°S 90–91°E and further north are searched for but never relocated. On 28 March the search area shifts about 1,100 km north-east on updated radar analysis.',
    refs: ['WIKI_TIMELINE', 'ATSB2017'],
    location: [90.8, -43.5],
    zoom: 4.5,
    chapter: 'search',
  },
  {
    date: '2014-03-24T14:00:00Z',
    dateLabel: '24 Mar 2014',
    category: 'Flight',
    title: 'Malaysia: “MH370 ended in the southern Indian Ocean”',
    detail:
      'In a televised statement, the Prime Minister says the final satellite position was far from any possible landing site and concludes, with no survivors, that the flight ended in the southern Indian Ocean. The northern corridor is ruled out.',
    refs: ['WIKI_TIMELINE', 'ASHTON2015'],
  },
  {
    date: '2014-03-30T00:00:00Z',
    dateLabel: '30 Mar 2014',
    category: 'Search',
    title: 'Joint Agency Coordination Centre established',
    detail:
      'Australia creates the JACC, led by Angus Houston, to coordinate the multinational search effort and communicate with families and governments. It becomes operational on 31 March.',
    refs: ['WIKI_TIMELINE', 'ATSB2017'],
  },
  {
    date: '2014-04-02T00:00:00Z',
    dateLabel: '2–17 Apr 2014',
    category: 'Search',
    title: 'Acoustic search for the flight-recorder beacons',
    detail:
      'HMS Echo, Haixun 01 and ADV Ocean Shield search for the underwater locator beacons. Ocean Shield’s towed pinger locator records possible signals on 5 and 8 April near 21°S; analysis finds they do not match the nominal beacon characteristics.',
    refs: ['ATSB2017', 'WIKI_TIMELINE'],
    location: [104.0, -21.1],
    zoom: 6.0,
    chapter: 'search',
  },
  {
    date: '2014-04-14T00:00:00Z',
    dateLabel: '14 Apr – 28 May 2014',
    category: 'Search',
    title: 'Bluefin-21 scans the seabed near the detections',
    detail:
      'The autonomous underwater vehicle completes 30 missions, scanning about 860 km² at depths of 3,000–5,000 m. On 29 May the ATSB says the area around the acoustic detections can be discounted as the final location.',
    refs: ['ATSB2017', 'WIKI_TIMELINE'],
    location: [104.0, -21.1],
    zoom: 6.0,
    chapter: 'search',
  },
  {
    date: '2014-04-28T00:00:00Z',
    dateLabel: '28 Apr 2014',
    category: 'Search',
    title: 'Surface search concluded',
    detail:
      'After 52 days, the surface search ends. The ATSB assumes responsibility for the underwater search; planning for a commercial deep-water sonar survey begins.',
    refs: ['ATSB2017'],
  },
  {
    date: '2014-05-27T00:00:00Z',
    dateLabel: '27 May 2014',
    category: 'Investigation',
    title: 'Raw satellite communication log released',
    detail:
      'After weeks of public pressure, Malaysia releases the Inmarsat SATCOM ground-station log for MH370, allowing independent groups to examine the BTO/BFO data for the first time.',
    refs: ['WIKI_TIMELINE', 'WIKI'],
  },
  {
    date: '2014-06-26T00:00:00Z',
    dateLabel: '26 Jun 2014',
    category: 'Search',
    title: 'Next underwater search phase defined',
    detail:
      'The ATSB publishes “Definition of Underwater Search Areas”, prioritising about 60,000 km² of seabed along the 7th arc, and notes that an unresponsive crew or hypoxia scenario best fits the available evidence — a contested assessment, not a finding of cause.',
    refs: ['ATSB2017', 'WIKI_TIMELINE'],
  },
  {
    date: '2014-10-06T00:00:00Z',
    dateLabel: '6 Oct 2014',
    category: 'Search',
    title: 'Underwater sonar search begins',
    detail:
      'The GO Phoenix begins searching the seafloor about 1,800 km west of Western Australia. Fugro Discovery, Fugro Equator and later Fugro Supporter and Havila Harmony join; the search area is doubled from 60,000 to 120,000 km² in April 2015.',
    refs: ['ATSB2017', 'WIKI_TIMELINE'],
    location: [96.0, -35.0],
    zoom: 5.0,
    chapter: 'search',
  },
  {
    date: '2015-01-29T00:00:00Z',
    dateLabel: '29 Jan 2015',
    category: 'Investigation',
    title: 'Malaysia declares the disappearance an accident',
    detail:
      'In accordance with Annexes 12 and 13 of the Chicago Convention, Malaysia formally declares the disappearance an accident and assumes that all 239 people on board are dead.',
    refs: ['WIKI', 'WIKI_TIMELINE'],
  },
  {
    date: '2015-03-08T00:00:00Z',
    dateLabel: '8 Mar 2015',
    category: 'Investigation',
    title: 'First interim report and Factual Information released',
    detail:
      'Malaysia publishes factual information on the aircraft, crew, cargo, weather and communications. It reveals, among other details, that the battery of the underwater locator beacon on the flight data recorder had expired in December 2013.',
    refs: ['FI2015', 'WIKI_TIMELINE'],
  },
  {
    date: '2015-07-29T00:00:00Z',
    dateLabel: '29 Jul 2015',
    category: 'Debris',
    title: 'Right flaperon found on Réunion Island',
    detail:
      'A wing flaperon is recovered from a beach on Réunion. French, Malaysian, Boeing and US investigators identify it as coming from 9M-MRO; on 5 August Malaysia’s Prime Minister calls it “conclusively confirmed”. It is the first physical evidence from MH370.',
    refs: ['ATSB2017', 'SIR'],
    location: [55.448, -20.88],
    zoom: 5.8,
    chapter: 'debris',
  },
  {
    date: '2015-12-27T00:00:00Z',
    dateLabel: 'Dec 2015 – Jun 2016',
    category: 'Debris',
    title: 'Parts come ashore across the western Indian Ocean',
    detail:
      'A wing flap fairing (Mozambique), horizontal stabiliser panel (Mozambique), engine cowling (South Africa), cabin panel (Rodrigues), outboard wing flaps (Mauritius and Tanzania) and more are recovered. By July 2018 Malaysia had assessed 21 pieces as confirmed or likely to be from MH370.',
    refs: ['SIR', 'ATSB2017'],
    location: [36.0, -24.0],
    zoom: 3.7,
    chapter: 'debris',
  },
  {
    date: '2016-07-22T00:00:00Z',
    dateLabel: '22 Jul 2016',
    category: 'Search',
    title: 'Tripartite ministers agree to suspend after 120,000 km²',
    detail:
      'Ministers from Australia, China and Malaysia agree that the search will be suspended once the 120,000 km² area is complete unless new credible evidence points elsewhere. Less than 10,000 km² remained at that date.',
    refs: ['WIKI_TIMELINE', 'ATSB2017'],
  },
  {
    date: '2016-09-15T00:00:00Z',
    dateLabel: '15 Sep 2016',
    category: 'Debris',
    title: 'Right outboard flap from Pemba Island confirmed',
    detail:
      'Malaysia confirms that the right outboard wing flap found on Pemba Island, Tanzania, came from 9M-MRO through part numbers and date stamps. Its retracted setting is later cited by the ATSB as evidence against a controlled ditching.',
    refs: ['ATSB2017', 'SIR'],
    location: [39.799, -5.169],
    zoom: 5.8,
    chapter: 'debris',
  },
  {
    date: '2016-12-20T00:00:00Z',
    dateLabel: '20 Dec 2016',
    category: 'Search',
    title: 'First Principles Review identifies a new high-probability area',
    detail:
      'An expert review finds that 99% of the DSTG analysis results lie within 25 NM of the 7th arc and identifies an area of about 25,000 km², mostly north of the area then being searched, as having the highest likelihood of containing the wreckage.',
    refs: ['ATSB2016FPR', 'ATSB2017', 'CSIRO2017'],
  },
  {
    date: '2017-01-17T00:00:00Z',
    dateLabel: '17 Jan 2017',
    category: 'Search',
    title: 'First underwater search suspended',
    detail:
      'After 1,046 days, the tripartite governments suspend the search. More than 120,000 km² of seabed has been searched with high confidence; 710,000 km² has been mapped; nothing linked to MH370 has been found.',
    refs: ['ATSB2017'],
  },
  {
    date: '2017-08-16T00:00:00Z',
    dateLabel: '16 Aug 2017',
    category: 'Investigation',
    title: 'CSIRO: drift evidence points near 35.6°S, 92.8°E',
    detail:
      'CSIRO’s third drift report, using ocean models, measured flaperon drift, satellite imagery and search evidence, identifies 35.6°S 92.8°E as the most likely impact location — north-east of the main 120,000 km² search zone.',
    refs: ['CSIRO2017', 'ATSB2017'],
    location: [92.8, -35.6],
    zoom: 6.0,
    chapter: 'search',
  },
  {
    date: '2017-10-03T00:00:00Z',
    dateLabel: '3 Oct 2017',
    category: 'Investigation',
    title: 'ATSB publishes final operational search report',
    detail:
      'The 440-page report documents the surface, acoustic and underwater searches, debris and drift analysis, weather, and the remaining area of highest probability. It concludes that the reasons for the loss cannot be established with certainty until the aircraft is found.',
    refs: ['ATSB2017'],
  },
  {
    date: '2018-01-22T00:00:00Z',
    dateLabel: '22 Jan – 29 May 2018',
    category: 'Search',
    title: 'Ocean Infinity’s first search',
    detail:
      'Under a “no find, no fee” agreement with Malaysia, Ocean Infinity’s Seabed Constructor searches sites along the 7th arc, including the 25,000 km² area identified in 2016. The company reports covering more than 112,000 km². Nothing is found.',
    refs: ['SIR', 'MOT20260306', 'OPENMAP'],
    location: [93.0, -33.0],
    zoom: 4.7,
    chapter: 'search',
  },
  {
    date: '2018-07-30T00:00:00Z',
    dateLabel: '30 Jul 2018',
    category: 'Investigation',
    title: 'Malaysia publishes final Safety Investigation Report',
    detail:
      'The report sets out the factual record and analysis. It says the real cause of the disappearance cannot be determined without the wreckage and flight recorders. It finds that the aircraft was taken off its filed route manually, “either by the pilot or a third party”, without establishing who or why.',
    refs: ['SIR', 'WIKI'],
  },
  {
    date: '2024-12-20T00:00:00Z',
    dateLabel: '20 Dec 2024',
    category: 'Search',
    title: 'Malaysia approves a new Ocean Infinity search',
    detail:
      'The Cabinet approves a new “no find, no fee” search proposal covering about 15,000 km² in the southern Indian Ocean, with a potential fee of US$70 million if the wreckage is found.',
    refs: ['MOT20251203', 'WIKI_TIMELINE', 'BBC20261207'],
  },
  {
    date: '2025-03-25T00:00:00Z',
    dateLabel: '25–28 Mar 2025',
    category: 'Search',
    title: 'New search agreement signed; Phase 1 begins',
    detail:
      'Malaysia signs the service agreement with Ocean Infinity. The first phase runs for four days before being paused for seasonal weather and prior commitments.',
    refs: ['MOT20260306', 'WIKI_TIMELINE'],
    location: [92.8, -35.0],
    zoom: 5.5,
    chapter: 'search',
  },
  {
    date: '2025-12-30T00:00:00Z',
    dateLabel: '31 Dec 2025 – 23 Jan 2026',
    category: 'Search',
    title: 'Phase 2 surveys the seabed; no findings',
    detail:
      'The search resumes for 24 operational days. Across both phases: 28 operational days and about 7,571 km² of seabed surveyed. On 8 March 2026 Malaysia says the search has not yielded any findings confirming the wreckage.',
    refs: ['MOT20260306', 'OI2026'],
    location: [92.8, -35.0],
    zoom: 5.5,
    chapter: 'search',
  },
  {
    date: '2026-06-29T00:00:00Z',
    dateLabel: '29 Jun 2026',
    category: 'Search',
    title: 'Contract extended to 30 June 2027',
    detail:
      'The Cabinet agrees a twelve-month extension, from 1 July 2026 to 30 June 2027, on the same terms, to complete the remaining area. Ocean Infinity says it has spent 151 days at sea and mapped more than 140,000 km² since 2018.',
    refs: ['MOT20260629', 'OI2026', 'AP20261207'],
  },
  {
    date: '2026-12-06T00:00:00Z',
    dateLabel: '6 Dec 2026',
    category: 'Search',
    title: 'Third phase resumes with Armada 86-05',
    detail:
      'The deep-sea search resumes intermittently for a cumulative 60 days in a designated target area assessed as having the highest probability of locating the aircraft. As of 1 January 2027 no find has been announced and the contract runs to 30 June 2027.',
    refs: ['MOT20251207', 'AP20261207', 'BBC20261207'],
    location: [92.8, -35.0],
    zoom: 5.5,
    chapter: 'search',
  },
];

export const CHRONOLOGY: ChronologyItem[] = [...CHRONOLOGY_UNSORTED].sort(
  (a, b) => Date.parse(a.date) - Date.parse(b.date),
);
