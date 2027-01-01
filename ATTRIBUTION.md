# Attribution, licences and data provenance

This project combines original code and design with public-domain, open-licence and official data. Each third-party work is credited below. The in-app **Sources & licences** drawer repeats these references with links.

## 1. Official investigation and search records

- **Malaysian ICAO Annex 13 Safety Investigation Team**, *Safety Investigation Report MH370 (9M-MRO)*, MH370/01/2018, 2 July 2018. Malaysian Ministry of Transport. Archived copy: <https://web.archive.org/web/20180814134451/http://mh370.mot.gov.my/MH370SafetyInvestigationReport.pdf>. Alternate copy: Skybrary.
- **Malaysian ICAO Annex 13 Safety Investigation Team**, *Factual Information: Safety Investigation for MH370*, MH370/01/15, 8 March 2015.
- **Australian Transport Safety Bureau**, *The Operational Search for MH370*, AE-2014-054, 3 October 2017. <https://www.atsb.gov.au/sites/default/files/media/5773565/operational-search-for-mh370_final_3oct2017.pdf>. ATSB material is published under CC BY 3.0 Australia unless otherwise marked.
- **ATSB**, *MH370 — First Principles Review*, 20 December 2016; *MH370 — Flight Path Analysis Update*, 8 October 2014; debris examination updates (2016–2017); *Statement on Mr Richard Godfrey’s analysis of the location for missing aircraft MH370* (2022).
- **Ministry of Transport Malaysia**: MH370 media releases and updates (3 December 2025; 6 March 2026; 29 June 2026; 7 December 2026).
- **Ocean Infinity**, *Conclusion of the search for Malaysian Airlines flight MH370*, 8 March 2026.
- **Civil Aviation Authority of Malaysia**, AIP Malaysia ENR 3.3 / ENR 4.4 (route and waypoint coordinates); AIP Thailand / AIP Malaysia boundary data as compiled in the open search map.
- **Geoscience Australia**, *Southern Indian Ocean (MH370) Bathymetry 2017 150m* and AusSeabed search-coverage layers. © Governments of Australia, Malaysia and the People’s Republic of China, released under CC BY 4.0 (phase 2 release DOI 10.4225/25/5b0cd2b84a2dc).

## 2. Peer-reviewed and independent analyses

- **Ashton, C., Shuster Bruce, A., Colledge, G. & Dickinson, M.** (2015). “The Search for MH370.” *Journal of Navigation* 68(1): 1–22. <https://doi.org/10.1017/S037346331400068X>. BTO/BFO values, satellite position/velocity, BTO bias and model used to compute the handshake arcs.
- **Davey, S., Gordon, N., Holland, I., Rutten, M. & Williams, J.** (2016). *Bayesian Methods in the Search for MH370*. Springer, open access. <https://doi.org/10.1007/978-981-10-0379-0>. Figure 4.1 used as the source for the traced radar track.
- **Griffin, D. A., Oke, P. R. & Jones, E. M.** (2016). *The search for MH370 and ocean surface drift*, EP167888, CSIRO for the ATSB (Part I; summarised in the ATSB First Principles Review 2016).
- **Griffin, D. A. & Oke, P. R.** (2017). *The search for MH370 and ocean surface drift — Part III*, EP174155, CSIRO for the ATSB. <https://www.atsb.gov.au/sites/default/files/media/5773371/mh370_csiro-ocean-drift-iiil.pdf>.
- **Nesterov, O.** (2018). “Consideration of various aspects in a drift study of MH370 debris.” *Ocean Science* 14: 387–402. <https://doi.org/10.5194/os-14-387-2018>.
- **Ulich, B., Godfrey, R., Iannello, V. & Banks, A.** (2020). *The Final Resting Place of MH370*. Independent report. <https://mh370.radiantphysics.com/2020/03/09/new-report-released-for-mh370-search/>.
- **Blelly, P. & Marchand, J.-L.** (2023). *Analysis of the trajectory of Flight MH370*, v2.0. Independent report. <https://www.mh370-caption.net/wp-content/uploads/3-known-trajectory-and-recalculated-trajectory.pdf>.

Independent estimates are plotted only as published estimates. They are not adopted as fact and the atlas advances no theory of cause.

## 3. Scientific data used to compute or draw fields

- **ERA5 hourly data on single levels** (Hersbach et al., 2020), Copernicus Climate Change Service Climate Data Store, DOI 10.24381/cds.adbb2d47. Retrieved through the Open-Meteo Historical Weather API for 2 m temperature, humidity, precipitation, cloud cover, 10 m wind and MSL pressure at 14 locations on 7–8 March 2014. Contains modified Copernicus Climate Change Service information.
- **HYCOM + NCODA GOFS 3.1** (GLBv0.08, expt_53.X), surface (0 m) water_u / water_v, valid 8 March 2014 12:00 UTC, subset 35–120°E, 45°S–10°N via <https://ncss.hycom.org/>. Hycom Consortium data; model analysis, not drifter observations.
- **NASA Blue Marble: Shaded Relief and Bathymetry** via NASA EOSDIS GIBS (public domain). WMTS tile endpoint at `gibs.earthdata.nasa.gov`.
- **GEBCO Compilation Group (2026), GEBCO 2026 Grid**, WMS `GEBCO_LATEST` layer via `wms.gebco.net`.
- **MTSAT-2 10.8 µm infrared (JMA / Chiba University CEReS), MODIS cloud mask (NASA LAADS DAAC), MERRA-2 cloud and wind (NASA GES DISC/GMAO)** — cloud and sea-state summaries for the 7th arc around 00:19–00:22 UTC on 8 March 2014, processed by the MH370 Open Search Map as described in its `sources/visibility-2014.md` and `sources/sea-state.md`.

## 4. Open data layers reused from MH370 Open Search Map

Repository: <https://github.com/lilani-dk/mh370-open-search-map> (accessed 1 January 2027). Code MIT; map layers CC BY 4.0. We are grateful for this open, provenance-labelled compilation. Reused layers and derived tables include:

- 7th arc, sea-level and UGIB-2020 variants, ±25 NM band, and handshake arcs 1–6, computed from Ashton et al. (2015) (`src/seventh-arc.js`, `layers/arc7.geojson`, `layers/handshake-arcs.geojson`).
- Simplified official ATSB 2014–17 sonar coverage (from Geoscience Australia WFS), Ocean Infinity 2018 coverage traced from Malaysian update maps, and the approximate 2025–27 target zone.
- Flight-event compilation (`sources/flight-events.json`), radar track traced from DSTG Figure 4.1 (`sources/radar-traced.geojson`, `sources/radar-traced.md`), sea-state and cloud/visibility summaries, radar-site layer, acoustic-detection layer, airspace layer, estimated end-point compilation.
- Debris find coordinates/catalogue and debris image index; model drift paths (OSCAR + MERRA-2); the real-buoy transition test used in the drift comparison (`sources/drift-buoys.json`).
- Aircraft dossier compilation (`sources/airplane.json`) and its page references to the 2015 Factual Information and 2018 Safety Investigation Report.

**Not reused:** the open map’s Bayesian “residual HPD” model, its own search-area “suggestion”, WSPR claims, or any of its narrative/design. Those are not part of the official evidence base and are not presented here.

Attribution wording for these layers: *“MH370 Open Search Map (lilani-dk), CC BY 4.0”*, and for official coverage also *“© the Governments of Australia, Malaysia and the People’s Republic of China, CC BY 4.0, via Geoscience Australia.”*

## 5. Crash-site candidate calculations

The crash-site chapter (`07 · Crash site`) is generated by `scripts/build_crash_candidates.py` from the atlas’s own published layers (`arc7.geojson`, `arc7-band.geojson`, `atsb-coverage.geojson`, `oi-2018-coverage.geojson`, `oi-2025-zone.geojson`, `estimates-independent.geojson`, `sea-state-2014.geojson`, `ocean-currents.geojson`). Outputs are `public/data/crash-sites.geojson`, `crash-context.geojson` and `crash-data.json`.

- The ATSB priority-window outline, the three priority gaps, the southern gap and the Nesterov 28–30°S footprint are **derived** by set operations and clipping, using a local equirectangular km grid. They are not official contours and do not represent probabilities.
- The CSIRO 50 km zone is a **derived** visual footprint: a 50 km buffer around CSIRO’s published point, clipped to the ±25 NM band and the east side of the 7th arc. CSIRO’s published analysis is the source of the point and the “within about 50 km” caveat; the polygon itself is not a CSIRO product.
- The Ulich 1σ ellipse is the published ellipse from Ulich et al. (2020); areas and search-coverage overlaps are computed by the atlas.
- Point estimates from CSIRO, Ulich et al., Blelly & Marchand and Hardy are plotted at their published coordinates; Hardy’s coordinate is as reported in the secondary sources listed in the references (Learmount, 5 November 2015; AirlineRatings / ATSB statement, 18 January 2016).
- Coverage layers are simplified official ATSB coverage (CC BY 4.0, Governments of Australia, Malaysia and the People’s Republic of China, via Geoscience Australia) and traced Ocean Infinity 2018 coverage (MH370 Open Search Map, CC BY 4.0). Small holes and mapping-edge residuals are inherited from those layers.
- Candidate grades B/C/D and all derived layer files in this section are original atlas work, released under the project licence (CC BY 4.0 for data). No probability density surface, bathymetry or sonar detection-probability model is used.

## 6. Basemaps and fonts

- **OpenFreeMap** Fiord vector style, OpenMapTiles schema, map data © OpenStreetMap contributors. <https://openfreemap.org/>. No API key required.
- **GEBCO WMS** and **NASA GIBS** as above.
- Fonts: **Inter** (SIL OFL 1.1), **Newsreader** (SIL OFL 1.1), **IBM Plex Mono** (SIL OFL 1.1), self-hosted through `@fontsource` packages. Map labels use OpenFreeMap-hosted Noto Sans glyphs.
- The previous prototype used Esri Ocean Base and CARTO basemaps; those were removed because in 2026 they watermark tiles without an API key.

## 7. Images

- **Aircraft photograph**: “MAS plane.jpg” by Ohconfucius, via Wikimedia Commons, CC BY-SA 2.0 <https://creativecommons.org/licenses/by-sa/2.0/>. Source: <https://commons.wikimedia.org/wiki/File:MAS_plane.jpg>. Cropped and colour-graded for display; derivative remains under CC BY-SA 2.0.
- **Debris photographs** (in `public/images/debris/`): ATSB figures from *The Operational Search for MH370* (3 October 2017), CC BY 3.0 Australia; and Geoscience Australia Record 2017/11 (Tran et al. 2017), CC BY 4.0, as appended in the ATSB report. The full credit is shown on each image in the app. Photos of the flaperon held by the BEA are not hosted and only linked in the source data.

## 8. Secondary reporting and encyclopaedic cross-checks

- Associated Press, “Another attempt underway to locate missing Malaysia Airlines jet MH370”, 7 December 2026.
- BBC News, “Search for MH370 plane which vanished 12 years ago resumes as families cling to hope”, 7 December 2026.
- Wikipedia, “Malaysia Airlines Flight 370” (accepted revision 30 December 2026) and “Timeline of Malaysia Airlines Flight 370”. Used only for overview and chronology cross-checks; underlying primary documents are cited for specific facts.
- David Learmount, “Latest phase of MH370 search gets interesting”, 5 November 2015 (updated 7 December 2015), and AirlineRatings / ATSB statement, 18 January 2016 — secondary sources for the Hardy (2015) independent glide point, included only as a low-confidence published estimate.
- Malaysia Airlines / The Star / Malaysiakini / NBC / FlightGlobal crew lists as recorded in the open search map’s aircraft dossier.

## 9. Corrections

If any datum is wrong or a better primary source exists, open an issue or update the relevant file in `public/data/`, then add a dated entry to `src/data/chronology.ts`. Corrections are preferable to silent edits.
