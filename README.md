# MH370 — Evidence Atlas

**Live demo:** <https://nickshulhin.com/mh370/>

![MH370 Evidence Atlas screenshot](https://storage.googleapis.com/nickshulhin-static/images/mh370/atlas.png)

An interactive, source-referenced map of Malaysia Airlines Flight 370 (7–8 March 2014). The project reconstructs the flight, the satellite evidence, twelve years of searching, the debris record, the aircraft, the people on board and the remaining candidate crash-site regions against one clock.

**Data current to 1 January 2027.** The December 2026 Ocean Infinity search phase was ongoing at that date; no discovery had been announced.

The guiding rule is simple: **recorded facts, official findings, derived values, traced/approximate positions and model output are kept distinct — and unknowns stay unknown.** The map never draws an invented path after the last radar return.

---

## Quick start

Requires Node.js 20.19+ (or 22+) and npm.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production bundle in dist/
npm run preview   # serve dist/ at http://localhost:4173
npm run typecheck
```

The app is a static single-page site (Vite + React + TypeScript + MapLibre GL JS). It can be deployed to any static host or subfolder; the production build uses relative asset paths, and `dist/` is self-contained apart from the map tiles and glyphs listed below.

---

## What is in the atlas

### 01 · Flight
- Timeline from 16:20 UTC on 7 March 2014 to 01:30 UTC on 8 March (33,000 simulated seconds), with play/pause, four timelapse rates (1–10 minutes of flight per real second), scrubbing and previous/next-event keys.
- **63 timestamped events** — route clearance, push-back, taxi, take-off, ATC clearances, ACARS samples, last radio call, transponder loss, radar turn-back, phone-network registration, radar gaps, SATCOM log-ons, unanswered calls, distress declaration and failed interrogation.
- **Aircraft state at every playback instant**: altitude, ground speed, heading, fuel, transponder, ACARS, SATCOM/SDU, radar contact, radio and weather. Each value is tagged recorded/derived/unknown; when the official record is silent the field says *Not published*.
- **Position handling**: recorded ACARS fixes and waypoints up to IGARI; after IGARI, a radar track **traced from DSTG Figure 4.1** (with estimated times, ±1–2 min). After the last military radar return at 18:22:12 UTC the aircraft marker disappears and only the active BTO arc is highlighted.
- Filed flight plan (14 waypoints from the SIR, AIP coordinates), N571 waypoints, radar-site coverage, FIR/ADIZ boundaries and radar-site result cards.
- Weather: nearest-hour ERA5 reanalysis at each position plus the official meteorological record (MTSAT infrared, weather radar, METARs, upper-air sounding and forecast charts).

### 02 · Signals
- All **seven Inmarsat handshakes** with BTO (µs), BFO (Hz), initiator and time; two unanswered satellite calls; the failed interrogation at 01:15:56 UTC.
- Seven handshake arcs computed from Ashton et al. (2015) with the published BTO model; the 7th arc (ATSB reference at 40,000 ft), a sea-level variant and the UGIB-2020 variant; the ±25 NM band.
- Inmarsat-3 F1 sub-satellite point and ground-track segment.
- A BFO/BTO “signal fingerprint” chart and plain-language explanations of what each measurement does and does not establish.
- Weather at the end of flight: ERA5 sea state, swell, wind and first light at 00:19 UTC along the 7th arc, plus MTSAT-2 cloud cover near 00:22 UTC.

### 03 · Search
- Five search programmes, each with its footprint, numbers, chronology and sources:
  1. Surface search (Mar–Apr 2014)
  2. Acoustic search / Bluefin-21 (Apr–May 2014)
  3. ATSB-led underwater search (Oct 2014 – Jan 2017)
  4. Ocean Infinity 2018 (Jan–May 2018)
  5. Ocean Infinity 2025–2027 (ongoing; contract to 30 June 2027)
- Layers: official simplified ATSB sonar coverage (>120,000 km²), traced Ocean Infinity 2018 coverage, the approximate 2025–27 target zone, the First Principles Review residual area, published end-point estimates, acoustic detections, and the 7th arc / band.
- An explicit “other lines examined” panel: flight simulator, satellite imagery, hydroacoustics, and why WSPR claims are not treated as evidence.

### 04 · Debris & drift
- All **21 pieces assessed** by the Malaysian investigation (3 confirmed, 7 almost certain, 8 highly likely, 3 likely), 19 of them with a mapped find spot and two with no published coordinates. Find markers are approximate place-name centroids or (for two finds) a ±50 km / ±10 km uncertainty area.
- 14 examined items that were **not attributed** (not identifiable or ruled out) are listed separately for completeness.
- ATSB debris photographs where the licence permits, with the original credit on each image.
- Example **particle drift paths** from an open model (OSCAR currents + MERRA-2 wind) — clearly labelled model output, never observed tracks.
- **HYCOM + NCODA surface currents for 8 March 2014 12:00 UTC** (0 m), drawn as direction/speed arrows from a public OPeNDAP subset.
- Competing drift evidence shown side by side: CSIRO’s official estimate (35.6°S, 92.8°E), an open finds-only model (≈26.5°S) and a test on real NOAA drifting buoys (≈23°S), with band shares.

### 05 · Aircraft
- Full dossier for **9M-MRO**: type, MSN/line number, delivery, engines, APU, weights, fuel, dimensions, maintenance, airworthiness and the 2012 wingtip repair.
- Cabin schematic and counts (35 business / 247 economy seats; the documented 282 vs 284 discrepancy), doors, crew rests and holds.
- The 12 crew by role, age and experience (names only where a published source ties a name to a role); the 8 further names released by Malaysia Airlines are listed without mapping them to roles.
- Passenger counts by nationality, class, children and infants; the two passengers on stolen passports (not treated as suspects).
- Cargo manifest, with the Motorola lithium-ion consignment and the mangosteen shipments highlighted and contextualised.
- Record and sources tab, including documented gaps and conflicts in the source material.
- Photograph of 9M-MRO by Ohconfucius / Wikimedia Commons (CC BY-SA 2.0).

### 06 · Chronology
- 40 sourced entries, 2014–2027, filterable by theme. Entries with a location open the relevant chapter and camera position.

### 07 · Crash site
- **No confirmed site exists.** Eleven candidate regions are mapped and graded with a chapter-specific confidence scheme: **A · Confirmed (0 — empty)**, **B · Official priority (3)**, **C · Published estimate (5)**, **D · Low confidence / unverified (3)**. Grades describe provenance, consistency with constraints and search outcome — not probability.
- **Derived unsearched gaps:** set subtraction of the mapped ATSB 2014–17 and traced Ocean Infinity 2018 coverage from (7th-arc ±25 NM band ∩ 32.5–36°S) leaves 598 km² inside the 2016 First Principles Review priority window: three gaps of 231, 212 and 103 km². A further 2,089 km² gap lies in 36–39.5°S (grade D).
- **Published estimates:** CSIRO 2017 preferred point (35.6°S, 92.8°E) with a derived 50 km zone, CSIRO’s two lower-likelihood west-of-arc points, the Ulich et al. 2020 published 1σ ellipse, and the derived Nesterov 2018 28–30°S corridor. Low-confidence points: Blelly & Marchand (2023) and Hardy (2015).
- **Context layers:** the derived FPR 2016 priority-window outline, ±25 NM band, 7th arc, mapped search coverage, the approximate 2025–27 envelope and published estimates.
- **Per-site detail:** scientific calculation, evidence for/against, geometry (centre, extent, area, distance from the arc, band/priority/zone membership), mapped-coverage overlap, nearest published estimate, ERA5 sea state and HYCOM surface flow at the latitude.
- Every site card carries sources and explicitly states its limits. The 2025–27 target and survey lines are not mapped by the authorities; the drawn envelope is approximate.

### Everywhere
- UTC / MYT (UTC+8) clock toggle.
- Layer panel with basemap switch, provenance badges and per-chapter reset.
- Clickable map features: debris markers, radar sites, acoustic detections, sea-state segments, search footprints, estimates and crash-site candidates open a source card.
- Full sources drawer with search and licence notes; method & uncertainty dialog; keyboard shortcuts (`Space`, `←`, `→`).
- Responsive layout: floating panels + dock on desktop, sheets + dock on tablet/mobile.

---

## Evidence vocabulary

| Label | Meaning |
|---|---|
| **Recorded** | A timestamped transmission, radar return, waypoint passage or measured value in an official record. |
| **Official** | A finding/assessment of an investigating authority; uncertainty is stated. |
| **Derived** | Calculated from published numbers (e.g. BTO arcs, groundspeed from fixes). |
| **Traced / approximate** | Read off a published figure, approximated from a place name, or interpolated between fixes. Not raw data. |
| **Modelled** | Computer model or reanalysis output (ERA5, HYCOM, drift particles). |
| **Unverified** | Reported only by a secondary source; shown for completeness, never counted as fact. |

The **Crash site** chapter adds a separate, chapter-specific candidate grading scheme — **A · Confirmed** (empty), **B · Official priority**, **C · Published estimate**, **D · Low confidence / unverified**. These grades combine provenance, consistency with official constraints and search outcome. They are not probabilities and do not replace the evidence vocabulary above.

---

## Key limitations (read these before interpreting the map)

1. **No position exists after 18:22:12 UTC.** Malaysia has not published the raw military radar returns. The line from IGARI to the last radar fix is traced from DSTG Figure 4.1 with times accurate to roughly ±1–2 minutes. After that, only rings are known — not points.
2. **A handshake is not a position.** BTO fixes distance from the satellite; BFO constrains motion. The 7th arc is the datum of the search, not the crash site.
3. **Weather and currents are reanalyses.** ERA5, HYCOM and the cloud summary describe model fields or satellite-derived summaries, not instruments on the aircraft.
4. **Search coverage is not uniform or complete.** The 2014–17 layer is simplified official coverage; 2018 is traced from Malaysian update maps and had gaps; the 2025–26 footprint has never been published as a map (only ~7,571 km² surveyed).
5. **Drift studies disagree.** CSIRO favours ≈35.6°S; finds-only open models and real-buoy tests pull north. No drift result is treated as a location.
6. **Sources conflict in places.** Timestamps differ by seconds/minutes (e.g. unanswered call 2: 23:13:58 SIR/ATSB, 23:14:03 Ashton et al., 23:15:58 DSTG). Where material, the detail field records the variant used.
7. **No theories of cause are advanced.** This is a map of evidence, not a reconstruction of intent. Passenger names, seat assignments and personal data are not shown.
8. **Crash-site candidates are not probabilities.** The grade A slot is empty. Unsearched gaps depend on simplified/traced coverage layers and may include data holidays or mapping edges; the 2025–27 target area is unmapped; the published estimates disagree and several lie partly or wholly inside areas already searched without success. No bathymetry or detection-probability weighting is used.

---

## Project structure

```
index.html
public/
  data/                  curated source data (GeoJSON/JSON) with provenance fields
  images/                aircraft photo + ATSB/GA debris photographs
src/
  App.tsx                state, playback loop, chapter navigation, camera requests
  components/
    MapView.tsx          MapLibre map, sources, layers, click/hover, icons, dynamic updates
    TopBar.tsx           brand, chapter tabs, time-zone toggle, tools
    PlaybackDock.tsx     transport, clock, phases, timeline ticks
    FlightPanel.tsx      63-event filterable timeline
    SignalsPanel.tsx     handshake cards, calls, signal chart, explainers
    SearchPanel.tsx      programmes, uncertainty, other evidence
    DebrisPanel.tsx      assessed items, drift comparison, currents legend, excluded items
    RightPanel.tsx       “Now” brief, aircraft state, weather, handshake/debris/programme/feature detail
    LayersPopover.tsx    basemap and layer switches
    SourcesDrawer.tsx    searchable references and licences
    MethodModal.tsx      how to read the atlas
    AircraftDossier.tsx  aircraft/cabin/crew/passengers/cargo dossier
    ChronologyPage.tsx   2014–2027 timeline
    CrashPanel.tsx       crash-site candidates, grade legend and gap calculation
    CrashDetail.tsx      per-site rationale, metrics, conditions and sources
    ui.tsx               badges, source links, small helpers
  data/
    references.ts        all references + evidence vocabulary
    chapters.ts          chapter metadata, layers, search programmes, basemaps
    chronology.ts        40 sourced entries
  lib/
    data.ts              data loading and weather helpers
    state.ts             flight model, track interpolation, aircraft state, phases
    mapStyle.ts          key-free basemap stack (OpenFreeMap + GEBCO + NASA Blue Marble)
    geo.ts, time.ts, evidence.ts
  styles.css
scripts/
  build_crash_candidates.py  reproducible derivation of crash-site polygons and metrics (requires shapely)
```

No data are fetched from private APIs at runtime. Basemap tiles/glyphs are requested from OpenFreeMap, GEBCO WMS, NASA GIBS and OpenFreeMap fonts; vectors/labels are © OpenStreetMap contributors via OpenMapTiles/OpenFreeMap. All thematic data are bundled in `public/data/`.

---

## Data provenance and licences

See [ATTRIBUTION.md](./ATTRIBUTION.md) and the in-app **Sources & licences** drawer for the complete list. In short:

- Official reports: Malaysian ICAO Annex 13 Safety Investigation Team (SIR 2018, Factual Information 2015), ATSB (Operational Search 2017, First Principles Review 2016, Flight Path Analysis Update 2014), AIP Malaysia, Malaysia MOT and Ocean Infinity statements.
- Crash-site candidate data: derived by `scripts/build_crash_candidates.py` from the published arc, coverage and estimate layers plus ERA5/HYCOM fields; the published CSIRO, Ulich, Nesterov, Blelly & Marchand and Hardy coordinates remain attributed to their authors. See [ATTRIBUTION.md](./ATTRIBUTION.md) section 5.
- Peer-reviewed: Ashton et al. (2015), DSTG (2016), CSIRO (2017), Nesterov (2018, referenced in the drift comparison).
- Scientific data: ERA5 (via Copernicus/Open-Meteo), HYCOM + NCODA (surface currents, 8 Mar 2014), NASA GIBS Blue Marble, GEBCO 2026, MTSAT-2/MODIS/MERRA-2 summary (via the open search map).
- Open data: many derived/traced layers come from **MH370 Open Search Map** (lilani-dk, data CC BY 4.0, code MIT), including the simplified official ATSB coverage, handshake-arc computation, radar-track trace, flight-event compilation, debris coordinates/catalogue and drift experiments.
- Base map: OpenFreeMap Fiord style (OpenMapTiles, © OpenStreetMap contributors), GEBCO WMS, NASA Blue Marble via GIBS. No key-required commercial basemap is used.
- Images: aircraft photo CC BY-SA 2.0 (Ohconfucius / Wikimedia Commons); debris photographs ATSB CC BY 3.0 Australia or Geoscience Australia CC BY 4.0 as credited on each image.

---

## Disclaimer

This is an independent, non-commercial educational/evidence-visualisation project. It is not affiliated with Malaysia Airlines, the Malaysian Ministry of Transport, the ATSB, Ocean Infinity or any investigating authority. The official reports and original datasets remain authoritative. If the wreckage is found or any datum is corrected, update the corresponding `public/data` file and add a dated note to the chronology.
