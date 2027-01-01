import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  CalendarDays,
  ExternalLink,
  FileText,
  Fuel,
  Info,
  LayoutGrid,
  Package,
  Plane,
  Ruler,
  Scale,
  ShieldCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { CHAPTER_BY_ID } from '../data/chapters';
import { SourceLink } from './ui';

const TABS = [
  { id: 'airframe', label: 'Airframe', icon: <Plane size={15} /> },
  { id: 'cabin', label: 'Cabin layout', icon: <LayoutGrid size={15} /> },
  { id: 'crew', label: 'Crew · 12', icon: <Users size={15} /> },
  { id: 'passengers', label: 'Passengers · 227', icon: <Users size={15} /> },
  { id: 'cargo', label: 'Cargo', icon: <Package size={15} /> },
  { id: 'record', label: 'Record & sources', icon: <FileText size={15} /> },
] as const;

type TabId = (typeof TABS)[number]['id'];

const CODE: Record<string, string> = {
  China: 'CN', Malaysia: 'MY', Indonesia: 'ID', Australia: 'AU', India: 'IN', France: 'FR',
  'United States': 'US', Ukraine: 'UA', Canada: 'CA', 'New Zealand': 'NZ', Netherlands: 'NL',
  Russia: 'RU', 'Chinese Taipei (Taiwan)': 'TW',
};

function SeatDots({ count, tone = 'economy' }: { count: number; tone?: 'business' | 'economy' }) {
  return (
    <span className={`seat-block ${tone}`}>
      {Array.from({ length: count }).map((_, i) => <i key={i} />)}
    </span>
  );
}

function CabinSchematic() {
  const businessRows = [1, 2, 3, 4, 5];
  const economyRows = useMemo(() => {
    const rows: number[] = [];
    for (let r = 11; r <= 27; r++) if (r !== 13) rows.push(r);
    for (let r = 29; r <= 41; r++) rows.push(r);
    return rows;
  }, []);
  return (
    <div className="cabin-schematic" aria-label="Schematic of the cabin layout">
      <div className="cabin-section-label"><span>Business · Golden Club Class</span><em>rows 1–5 · 2-3-2 · 35 seats</em></div>
      <div className="cabin-rows">
        {businessRows.map((r) => (
          <div className="cabin-row" key={`b${r}`}>
            <span className="row-num">{r}</span>
            <SeatDots count={2} tone="business" />
            <span className="aisle" />
            <SeatDots count={3} tone="business" />
            <span className="aisle" />
            <SeatDots count={2} tone="business" />
          </div>
        ))}
      </div>
      <div className="cabin-divider"><span>doors 2</span></div>
      <div className="cabin-section-label"><span>Economy · forward section</span><em>rows 11–27 (no row 13) · 2-5-2</em></div>
      <div className="cabin-rows economy">
        {economyRows.slice(0, 15).map((r) => (
          <div className="cabin-row" key={`e${r}`}>
            <span className="row-num">{r}</span>
            <SeatDots count={2} />
            <span className="aisle" />
            <SeatDots count={5} />
            <span className="aisle" />
            <SeatDots count={2} />
            {r === 27 && <span className="zone-tag">doors 3</span>}
          </div>
        ))}
      </div>
      <div className="cabin-divider"><span>galley / doors 3</span></div>
      <div className="cabin-section-label"><span>Economy · aft section</span><em>rows 29–41 · 2-5-2</em></div>
      <div className="cabin-rows economy">
        {economyRows.slice(15).map((r) => (
          <div className="cabin-row" key={`e${r}`}>
            <span className="row-num">{r}</span>
            <SeatDots count={2} />
            <span className="aisle" />
            <SeatDots count={5} />
            <span className="aisle" />
            <SeatDots count={2} />
          </div>
        ))}
      </div>
      <p className="tiny-note">
        Schematic only. Row numbers and seat letters are read from the low-resolution police seating diagrams reproduced in the SIR; no seat-occupancy chart or passenger names are shown. The reports’ text gives 35 business + 247 economy seats; the diagram itself carries 249 economy and 284 total.
      </p>
    </div>
  );
}

export default function AircraftDossier({ airplane }: { airplane: any }) {
  const [tab, setTab] = useState<TabId>('airframe');
  const meta = CHAPTER_BY_ID.aircraft;
  const ac = airplane.aircraft;
  const occ = airplane.occupants;
  const cabin = airplane.cabin;
  const cargo = airplane.cargo;
  const crew: any[] = airplane.crew ?? [];
  const nat: any[] = occ.nationalities ?? [];
  const maxNat = Math.max(...nat.map((n) => n.count));
  const cargoItems: any[] = cargo.items ?? [];
  const cargoMax = Math.max(...cargoItems.map((i) => i.weight_kg));
  const otherCrewNames: string[] = airplane.crew_other_names?.names ?? [];
  const sources: any[] = Object.entries(airplane.source_index ?? {}).map(([id, v]: any) => ({ id, ...v }));

  return (
    <div className="dossier">
      <div className="dossier-hero">
        <div className="dossier-hero-text">
          <div className="eyebrow"><span className="eyebrow-num">{meta.number}</span>{meta.eyebrow}</div>
          <h1>9M-MRO <em>and the 239 aboard</em></h1>
          <p className="dossier-blurb">{meta.blurb}</p>
          <div className="dossier-quickstats">
            <div><strong>239</strong><span>people on board</span></div>
            <div><strong>227</strong><span>passengers</span></div>
            <div><strong>12</strong><span>crew, all Malaysian</span></div>
            <div><strong>14</strong><span>passenger nationalities</span></div>
            <div><strong>10,806<span> kg</span></strong><span>cargo</span></div>
          </div>
        </div>
        <figure className="dossier-photo">
          <img src={`${import.meta.env.BASE_URL || './'}images/mas-777.jpg`} alt="9M-MRO, the Malaysia Airlines Boeing 777-200ER involved, photographed in 2013" />
          <figcaption>9M-MRO, photographed in 2013. <a href="https://commons.wikimedia.org/wiki/File:MAS_plane.jpg" target="_blank" rel="noopener noreferrer">Ohconfucius / Wikimedia Commons</a>, CC BY-SA 2.0 (cropped, colour-graded).</figcaption>
        </figure>
      </div>

      <div className="dossier-tabs" role="tablist" aria-label="Aircraft dossier sections">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            {t.icon}<span>{t.label}</span>
          </button>
        ))}
      </div>

      <div className="dossier-body">
        {tab === 'airframe' && (
          <div className="dossier-grid">
            <section className="dossier-main">
              <div className="dossier-section-head"><span className="eyebrow eyebrow-small">The machine</span><h2>A long-serving Boeing 777-200ER</h2></div>
              <div className="spec-grid">
                <div><span>Type</span><strong>{ac.type}</strong></div>
                <div><span>Registration / MSN</span><strong>{ac.registration} · MSN {ac.msn} · line {ac.line_no}</strong></div>
                <div><span>Manufactured</span><strong>{ac.manufactured}</strong></div>
                <div><span>Delivered new</span><strong>{ac.delivered}</strong></div>
                <div><span>Owner / operator</span><strong>{ac.owner_operator}</strong></div>
                <div><span>Engines</span><strong>2 × Rolls-Royce RB211 Trent 892B-17</strong></div>
                <div><span>APU</span><strong>Allied Signal GTCP 331-500B · S/N P1196</strong></div>
                <div><span>Airframe hours / cycles</span><strong>{ac.flight_hours.toLocaleString()} h · {ac.cycles.toLocaleString()} cycles <em>at 7 Mar 2014</em></strong></div>
                <div><span>Certificate of airworthiness</span><strong>M.0938, valid to 2 June 2014</strong></div>
                <div><span>Last A1 check</span><strong>23 Feb 2014 · 53,301:17 h · 7,494 cycles</strong></div>
              </div>

              <h3 className="subhead">Dimensions &amp; weights <small>type values for a 777-200ER where marked</small></h3>
              <div className="spec-grid compact">
                <div><span>Length</span><strong>{ac.length_m} m</strong></div>
                <div><span>Wingspan</span><strong>{ac.wingspan_m} m</strong></div>
                <div><span>Tail height</span><strong>{ac.height_m} m <em>(type range 18.42–18.76 m)</em></strong></div>
                <div><span>Max take-off weight</span><strong>{ac.mtow_kg.toLocaleString()} kg</strong></div>
                <div><span>Take-off weight, 7 Mar</span><strong>{ac.takeoff_weight_kg.toLocaleString()} kg</strong></div>
                <div><span>Zero-fuel weight</span><strong>{ac.zero_fuel_weight_kg.toLocaleString()} kg</strong></div>
                <div><span>Planned landing weight</span><strong>{ac.landing_weight_planned_kg.toLocaleString()} kg</strong></div>
                <div><span>Fuel after refuelling</span><strong>{ac.fuel_kg_at_departure.toLocaleString()} kg <em>(flight-deck indication; flight plan 49,100 kg)</em></strong></div>
              </div>

              <h3 className="subhead">Engines &amp; APU</h3>
              <div className="two-col-text">
                <div>
                  <h4>Engine 1 · left · S/N 51463</h4>
                  <p>Built November 2004; installed 8 May 2013. 40,779 hours and 5,574 cycles as of 7 March 2014.</p>
                </div>
                <div>
                  <h4>Engine 2 · right · S/N 51462</h4>
                  <p>Built October 2004; installed 15 June 2010. 40,046 hours and 5,508 cycles as of 7 March 2014.</p>
                </div>
                <div>
                  <h4>Auxiliary power unit</h4>
                  <p>Allied Signal GTCP 331-500B, S/N P1196, 22,093 hours as of 7 March 2014. The APU is part of the assessed explanation for the final log-on after fuel exhaustion.</p>
                </div>
                <div>
                  <h4>Maintenance history</h4>
                  <p>Last C check 29 Aug–26 Sep 2013; last D check 25 May–26 Jun 2010. On 9 Aug 2012 the right wingtip was damaged in a taxi collision at Shanghai Pudong and repaired by a Boeing AOG team (22 Sep–3 Oct 2012).</p>
                </div>
              </div>
              <div className="inline-sources">
                <SourceLink refId="FI2015" page="pp. 22–30" />
                <SourceLink refId="SIR" page="pp. 39–50" />
                <SourceLink refId="ATSB2017" page="pp. 13–14" />
              </div>
            </section>
            <aside className="dossier-aside">
              <div className="fact-card">
                <div className="card-kicker"><Fuel size={13} /> Fuel &amp; endurance</div>
                <p><strong>43,800 kg</strong> remaining at 35,004 ft in the last ACARS position report at 17:07:29 UTC.</p>
                <p>The ATSB states this was enough fuel for MH370 to remain airborne until approximately <strong>00:12 UTC</strong>. The final log-on came at 00:19:29 UTC.</p>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Wrench size={13} /> Airworthiness</div>
                <p>No significant defects were noted at the last A1 check. One expired item is documented: the battery of the underwater locator beacon on the flight data recorder had expired in December 2013.</p>
                <div className="inline-sources"><SourceLink refId="FI2015" page="p. 23–26" /><SourceLink refId="WIKI_TIMELINE" label="Interim report summary" /></div>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Info size={13} /> Secondary detail</div>
                <p>The first flight date, 14 May 2002, comes from a fleet database (Airfleets), not the official reports, and is marked as secondary.</p>
              </div>
            </aside>
          </div>
        )}

        {tab === 'cabin' && (
          <div className="dossier-grid wide-left">
            <section className="dossier-main">
              <div className="dossier-section-head"><span className="eyebrow eyebrow-small">Inside 9M-MRO</span><h2>Two cabins, eight doors, 282 seats</h2></div>
              <p className="dossier-p">
                After a 2006 retrofit the aircraft carried 35 business-class and 247 economy-class seats in the official text — 282 in all. The police seating diagram reproduced in the 2018 report shows 35 business and 249 economy seats (284 total). The reports do not resolve the two-seat difference.
              </p>
              <div className="cabin-stats">
                <div><strong>35</strong><span>business seats</span><em>2-3-2 · rows 1–5</em></div>
                <div><strong>247</strong><span>economy seats <i>text</i></span><em>2-5-2 · rows 11–41</em></div>
                <div><strong>8</strong><span>Type A doors</span><em>1L–4L and 1R–4R, each with a slide-raft</em></div>
                <div><strong>10</strong><span>cabin crew aboard</span><em>minimum legal complement: 8</em></div>
              </div>
              <CabinSchematic />
            </section>
            <aside className="dossier-aside">
              <div className="fact-card">
                <div className="card-kicker"><Users size={13} /> Who sat where</div>
                <p><strong>10 passengers</strong> in business (rows 1–4). <strong>127</strong> in forward economy (rows 11–27) and <strong>90</strong> in rear economy (rows 29–41).</p>
                <p>Children and infants: the SIR counts <strong>3 children and 2 infants</strong> among the 227 passengers.</p>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><LayoutGrid size={13} /> Cabin features</div>
                <p>Forward flight-crew rest area behind the cockpit; a cabin-crew rest compartment in the aft lower lobe reached through a door beside 3R. Reinforced flight-deck door with a video surveillance system. Galleys and lavatories at the door 1, 2, 3 and rear areas.</p>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><AlertTriangle size={13} /> What is not public</div>
                <p>Seat pitch, exact seating assignments and meal-service timing are not in the official reports. No passenger names or individual seat numbers are shown in this atlas.</p>
              </div>
              <div className="inline-sources">
                <SourceLink refId="FI2015" page="pp. 26, 84; appendix 1.6E" />
                <SourceLink refId="SIR" page="pp. 75, 263–272, 421" />
              </div>
            </aside>
          </div>
        )}

        {tab === 'crew' && (
          <div>
            <div className="dossier-section-head"><span className="eyebrow eyebrow-small">Those working the flight</span><h2>Twelve Malaysian crew: two pilots, ten in the cabin</h2></div>
            <div className="crew-grid">
              {crew.map((c, i) => (
                <article key={i} className={`crew-card ${i < 2 ? 'flight-crew' : ''}`}>
                  <div className="crew-card-top">
                    <span className="crew-role">{c.role}</span>
                    <span className="crew-age">{c.age != null ? `${c.age} years` : ''}</span>
                  </div>
                  <h3>{c.name ?? <em>Not named in the official report</em>}</h3>
                  <p>{c.experience}</p>
                  {c.note && <p className="crew-note">{c.note}</p>}
                  {c.name_source_note && <p className="crew-note">{c.name_source_note}</p>}
                </article>
              ))}
            </div>
            <div className="crew-extra">
              <div className="fact-card">
                <div className="card-kicker"><Users size={13} /> Eight further cabin-crew names</div>
                <p>Malaysia Airlines released 12 crew names on 8 March 2014. Four can be matched to roles through published sources; the remaining eight names are listed here without attaching them to roles or ages:</p>
                <div className="name-chips">{otherCrewNames.map((n) => <span key={n}>{n}</span>)}</div>
                <div className="inline-sources"><SourceLink refId="WIKI" label="Published crew list — see references" /></div>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Info size={13} /> Crew facts</div>
                <ul className="plain-list">
                  {(airplane.crew_notes ?? []).map((n: string, i: number) => <li key={i}>{n}</li>)}
                </ul>
              </div>
            </div>
            <div className="inline-sources pad">
              <SourceLink refId="FI2015" page="pp. 13–20, 84" />
              <SourceLink refId="SIR" page="pp. 26, 421" />
              <SourceLink refId="WIKI" label="Crew background and public list (secondary)" />
            </div>
          </div>
        )}

        {tab === 'passengers' && (
          <div className="dossier-grid">
            <section className="dossier-main">
              <div className="dossier-section-head"><span className="eyebrow eyebrow-small">227 passengers</span><h2>Fourteen nationalities, one cabin</h2></div>
              <div className="nat-chart">
                {nat.map((n) => (
                  <div className="nat-row" key={n.country}>
                    <span className="nat-country"><span className="flag">{CODE[n.country] ?? (n.country.startsWith('Iran') ? 'IR' : '··')}</span>{n.country}</span>
                    <span className="nat-bar"><i style={{ width: `${Math.max(2, (n.count / maxNat) * 100)}%` }} /></span>
                    <span className="nat-count">{n.count}</span>
                  </div>
                ))}
              </div>
              <p className="tiny-note">
                Nationalities from SIR Table 1.18H, which sums to 227 passengers. All 12 crew were Malaysian, so 50 of the 239 people aboard were Malaysian. The last two entries are listed by the SIR as “Italy* (Iran)” and “Austria* (Iran)”: two Iranian passengers travelling on stolen passports.
              </p>
              <div className="inline-sources">
                <SourceLink refId="SIR" page="pp. 263–264" />
                <SourceLink refId="FI2015" page="pp. 12, 102" />
              </div>
            </section>
            <aside className="dossier-aside">
              <div className="fact-card">
                <div className="card-kicker"><Users size={13} /> At a glance</div>
                <div className="mini-stat-grid">
                  <div><strong>227</strong><span>passengers</span></div>
                  <div><strong>10</strong><span>business class</span></div>
                  <div><strong>217</strong><span>economy class</span></div>
                  <div><strong>3</strong><span>children</span></div>
                  <div><strong>2</strong><span>infants</span></div>
                  <div><strong>153</strong><span>from China</span></div>
                </div>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><ShieldCheck size={13} /> Stolen passports</div>
                <p>Two passengers boarded on passports that had been reported stolen in Thailand. They were identified as Iranian men, aged 19 and 29, travelling onwards to Frankfurt. Investigators and Interpol found no link to terrorism; they were assessed as asylum seekers. They are not treated as suspects in this atlas.</p>
                <div className="inline-sources"><SourceLink refId="WIKI" label="Wikipedia summary (secondary)" /><SourceLink refId="SIR" label="SIR 2018 · passenger record" /></div>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Info size={13} /> Privacy</div>
                <p>No passenger names, personal details or seating chart are reproduced. The official manifest is a record of people who died; this atlas maps the flight, not private lives.</p>
              </div>
            </aside>
          </div>
        )}

        {tab === 'cargo' && (
          <div className="dossier-grid">
            <section className="dossier-main">
              <div className="dossier-section-head"><span className="eyebrow eyebrow-small">In the holds</span><h2>10,806 kg of cargo — and two consignments that drew attention</h2></div>
              <p className="dossier-p">
                The aircraft carried 10,806 kg gross cargo in seven consignments, plus 3,324 kg of checked baggage. Four unit load devices of fresh mangosteens and a Motorola consignment containing lithium-ion batteries, chargers and radio accessories were examined closely by investigators. The official reports do not identify either consignment as the cause of the loss.
              </p>
              <div className="cargo-chart">
                {cargoItems.map((it) => (
                  <div key={it.description} className={`cargo-row ${/Lithium|mangosteen/i.test(it.description) ? 'notable' : ''}`}>
                    <div className="cargo-top">
                      <span className="cargo-name">{it.description}</span>
                      <strong>{it.weight_kg.toLocaleString()} kg</strong>
                    </div>
                    <span className="cargo-bar"><i style={{ width: `${Math.max(1.5, (it.weight_kg / cargoMax) * 100)}%` }} /></span>
                    <div className="cargo-detail"><span>{it.shipper}</span><span>{it.notes}</span></div>
                  </div>
                ))}
              </div>
              <div className="inline-sources">
                <SourceLink refId="FI2015" page="pp. 102–108" />
                <SourceLink refId="SIR" page="pp. 252–262" />
              </div>
            </section>
            <aside className="dossier-aside">
              <div className="fact-card amber">
                <div className="card-kicker"><Package size={13} /> Lithium-ion batteries</div>
                <p><strong>221 kg</strong> of the 2,453 kg Motorola consignment were lithium-ion batteries (two models, 7.4 V, 11.1–11.8 Wh). They were packed under IATA Section II provisions, handled as non-regulated cargo, and not screened again at KLIA after arriving from Penang.</p>
                <p>The official reports record the consignment and its handling but do not identify the cargo as the cause. No fire or cargo-related failure has been established.</p>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Package size={13} /> Mangosteens</div>
                <p><strong>4,566 kg</strong> in four containers, packed with water-soaked sponges. Between January and May 2014, 99 lithium-battery shipments and 85 mangosteen shipments flew on MAS services to Beijing; the two were carried together 36 times.</p>
              </div>
              <div className="fact-card">
                <div className="card-kicker"><Scale size={13} /> Load figures</div>
                <p>Cargo 10,806 kg gross (the seven consignments sum to 9,953 kg net). Checked baggage 3,324 kg. Passenger weight 17,015 kg. Compartment load 14,296 kg. The reports do not fully reconcile all weight columns.</p>
              </div>
            </aside>
          </div>
        )}

        {tab === 'record' && (
          <div>
            <div className="dossier-section-head"><span className="eyebrow eyebrow-small">Provenance</span><h2>Where the dossier comes from</h2></div>
            <p className="dossier-p">The aircraft, crew, passenger, cabin and cargo facts on this page are compiled from Malaysia’s Factual Information (2015) and Safety Investigation Report (2018), with Boeing’s airport-planning document for type dimensions and weights. The compilation and page citations are reused from the MH370 Open Search Map’s airplane dataset (CC BY 4.0).</p>
            <div className="record-grid">
              {sources.map((s) => (
                <article key={s.id} className="record-card">
                  <div className="record-ref">{s.id}</div>
                  <h3>{s.title}</h3>
                  {s.note && <p>{s.note}</p>}
                  <a href={s.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /> Open source</a>
                </article>
              ))}
            </div>
            <div className="record-gaps card">
              <div className="card-kicker"><AlertTriangle size={13} /> Documented gaps &amp; conflicts in the source record</div>
              <ul className="plain-list">
                {(ac.gaps ?? []).map((g: string, i: number) => <li key={i}>{g}</li>)}
                {(airplane.cabin.gaps ?? []).slice(0, 2).map((g: string, i: number) => <li key={`c${i}`}>{g}</li>)}
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
