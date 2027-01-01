#!/usr/bin/env python3
"""Build the derived candidate crash-site layers for the MH370 Evidence Atlas.

Inputs are the atlas' own public/data layers:
  arc7-band.geojson, arc7.geojson, atsb-coverage.geojson,
  oi-2018-coverage.geojson, oi-2025-zone.geojson, estimates-independent.geojson,
  sea-state-2014.geojson, ocean-currents.geojson

Outputs:
  public/data/crash-sites.geojson
  public/data/crash-context.geojson
  public/data/crash-data.json

Requires: shapely (pip install shapely). Run from the project root:
  PYTHONPATH=... python3 scripts/build_crash_candidates.py

All areal calculations use a local equirectangular grid in kilometres centred
on 35°S, 92°E (111.32 km per degree of longitude at that latitude; 110.57 km
per degree of latitude). They are geometric area calculations, not official
statistics.
"""
import json
import math
import warnings
from pathlib import Path

warnings.filterwarnings('ignore')
from shapely.geometry import LineString, Point, Polygon, box, mapping, shape  # noqa: E402
from shapely.ops import transform, unary_union  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'public' / 'data'

LAT0 = -35.0
MLAT = 110.57
MLON = 111.32 * math.cos(math.radians(LAT0))
LON0 = 92.0


def inv(lon, lat, z=None):
    return ((lon - LON0) * MLON, (lat - LAT0) * MLAT)


def fwd(x, y):
    return (x / MLON + LON0, y / MLAT + LAT0)


def proj(geom):
    return transform(inv, geom)


def unproj(geom):
    return transform(fwd, geom)


def round_coords(obj, nd=5):
    if isinstance(obj, (list, tuple)):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(v), nd) for v in obj]
        return [round_coords(v, nd) for v in obj]
    return obj


def feature_out(geom, props):
    return {
        'type': 'Feature',
        'properties': props,
        'geometry': {
            'type': geom.geom_type,
            'coordinates': round_coords(mapping(geom)['coordinates'], 5),
        },
    }


def make_topo(poly):
    """Keep the largest polygon if a difference produced fragments."""
    if poly.geom_type == 'MultiPolygon':
        return max(poly.geoms, key=lambda g: g.area)
    return poly


def main():
    band = proj(shape(json.load(open(DATA / 'arc7-band.geojson'))['features'][0]['geometry']))
    arc_feats = json.load(open(DATA / 'arc7.geojson'))['features']
    arc_row = [f for f in arc_feats if f['properties']['layer'] == 'arc7-atsb-reference'][0]
    arc = proj(shape(arc_row['geometry']))
    arc_ll = arc_row['geometry']['coordinates']

    atsb = unary_union([proj(shape(f['geometry'])) for f in json.load(open(DATA / 'atsb-coverage.geojson'))['features']])
    oi18 = unary_union([proj(shape(f['geometry'])) for f in json.load(open(DATA / 'oi-2018-coverage.geojson'))['features']])
    oi25 = unary_union([proj(shape(f['geometry'])) for f in json.load(open(DATA / 'oi-2025-zone.geojson'))['features']])
    prev = atsb.union(oi18)

    fpr = band.intersection(box(-2000, (-36 - LAT0) * MLAT, 2000, (-32.5 - LAT0) * MLAT))
    fpr_res = fpr.difference(prev)
    fpr_comps = sorted(
        [g for g in (list(fpr_res.geoms) if fpr_res.geom_type == 'MultiPolygon' else [fpr_res]) if g.area >= 50],
        key=lambda g: -g.area,
    )
    south_band = band.intersection(box(-2000, (-39.5 - LAT0) * MLAT, 2000, (-36 - LAT0) * MLAT))
    south_res = south_band.difference(prev)
    south_comps = sorted(
        [g for g in (list(south_res.geoms) if south_res.geom_type == 'MultiPolygon' else [south_res]) if g.area >= 50],
        key=lambda g: -g.area,
    )

    # East side of the 7th arc, for clipping the CSIRO 50 km buffer.
    east_side = Polygon(
        list(arc.coords)
        + [(5000.0, list(arc.coords)[-1][1]), (5000.0, list(arc.coords)[0][1])]
    )
    csiro_center = proj(Point(92.8, -35.6))
    csiro_zone = csiro_center.buffer(50.0, quad_segs=24).intersection(band).intersection(east_side)

    nesterov = band.intersection(box(-2000, (-30 - LAT0) * MLAT, 2000, (-28 - LAT0) * MLAT))
    nesterov_broad = band.intersection(box(-2000, (-30.5 - LAT0) * MLAT, 2000, (-25.5 - LAT0) * MLAT))

    # Published Ulich 1-sigma ellipse (originally lon/lat polygon).
    ulich = None
    for f in json.load(open(DATA / 'estimates-independent.geojson'))['features']:
        if f['properties']['id'] == 'ulich-2020-lep' and f['geometry']['type'] == 'Polygon':
            ulich = proj(shape(f['geometry']))

    # Sea state nearest segment by mean latitude.
    ss_feats = json.load(open(DATA / 'sea-state-2014.geojson'))['features']

    def sea_state(lat):
        def mean_lat(f):
            cs = f['geometry']['coordinates'][0] if f['geometry']['type'] == 'MultiLineString' else f['geometry']['coordinates']
            return sum(c[1] for c in cs) / len(cs)
        f = min(ss_feats, key=lambda x: abs(mean_lat(x) - lat))
        p = f['properties']
        return {
            'segmentLat': round(mean_lat(f), 2),
            'hs_m': p['hs_m'],
            'waves': p['waves'],
            'wind': p['wind'],
            'light': p['light'],
            'note': p.get('note', ''),
        }

    # HYCOM nearest grid cell.
    cur_feats = json.load(open(DATA / 'ocean-currents.geojson'))['features']

    def current(lon, lat):
        def dist(f):
            c = f['geometry']['coordinates']
            return math.hypot((c[0] - lon) * MLON, (c[1] - lat) * MLAT)
        f = min(cur_feats, key=dist)
        c = f['geometry']['coordinates']
        return {
            'speedMs': f['properties']['speed'],
            'dirDeg': f['properties']['dir'],
            'gridLon': round(c[0], 2),
            'gridLat': round(c[1], 2),
            'gridDistanceKm': round(dist(f), 1),
        }

    # Named published point estimates, projected.
    point_estimates = [
        ('csiro-best', 'CSIRO 2017 Part III · most likely', Point(92.8, -35.6)),
        ('csiro-west-a', 'CSIRO 2017 Part III · west (a)', Point(92.6, -34.7)),
        ('csiro-west-b', 'CSIRO 2017 Part III · west (b)', Point(91.8, -35.3)),
        ('ulich', 'Ulich et al. 2020 · best estimate', Point(93.7875, -34.2342)),
        ('blelly', 'Blelly & Marchand 2023', Point(93.03, -35.70)),
        ('hardy', 'Hardy 2015 · beyond the arc', Point(87.1055556, -39.3794444)),
    ]
    point_estimates = [(pid, name, proj(p)) for pid, name, p in point_estimates]

    def nearby(point_geom, exclude=()):
        out = []
        for pid, name, pg in point_estimates:
            if pid in exclude:
                continue
            out.append({'id': pid, 'name': name, 'distanceKm': round(point_geom.distance(pg), 1)})
        return sorted(out, key=lambda x: x['distanceKm'])[:3]

    def polygon_metrics(pg, center=None, exclude=()):
        c = center or pg.centroid
        clon, clat = fwd(c.x, c.y)
        b = pg.bounds
        latmin, latmax = fwd(c.x, b[1])[1], fwd(c.x, b[3])[1]
        lonmin, lonmax = fwd(b[0], c.y)[0], fwd(b[2], c.y)[0]
        cov = pg.intersection(prev).area / pg.area * 100
        return {
            'geometryClass': 'polygon',
            'center': [round(clon, 5), round(clat, 5)],
            'bounds': [round(lonmin, 3), round(latmin, 3), round(lonmax, 3), round(latmax, 3)],
            'areaKm2': round(pg.area, 1),
            'residualKm2': round(pg.difference(prev).area, 1),
            'coveragePct': round(cov, 2),
            'atsbCoveragePct': round(pg.intersection(atsb).area / pg.area * 100, 2),
            'oi2018CoveragePct': round(pg.intersection(oi18).area / pg.area * 100, 2),
            'oi2025ZonePct': round(pg.intersection(oi25).area / pg.area * 100, 2),
            'distArcKm': round(c.distance(arc), 1),
            'inBand': bool(band.buffer(0.01).contains(c)),
            'inFprWindow': bool(-36 <= clat <= -32.5 and band.buffer(0.01).contains(c)),
            'seaState': sea_state(clat),
            'current': current(clon, clat),
            'nearbyEstimates': nearby(c, exclude),
        }

    def point_metrics(lon, lat):
        p = proj(Point(lon, lat))
        return {
            'geometryClass': 'point',
            'center': [round(lon, 5), round(lat, 5)],
            'bounds': None,
            'areaKm2': None,
            'residualKm2': None,
            'coveragePct': None,
            'coveredByMappedSearch': bool(prev.contains(p)),
            'inAtsbCoverage': bool(atsb.contains(p)),
            'inOi2018Coverage': bool(oi18.contains(p)),
            'inOi2025Zone': bool(oi25.contains(p)),
            'distArcKm': round(p.distance(arc), 1),
            'inBand': bool(band.contains(p)),
            'inFprWindow': bool(band.contains(p) and -36 <= lat <= -32.5),
            'seaState': sea_state(lat),
            'current': current(lon, lat),
        }

    sites = []

    # ---- 01-03: unsearched gaps inside the FPR 2016 priority window ----
    gap_defs = [
        (
            'gap-central', '01', 'Central unsearched gap', 'Central gap', fpr_comps[0],
            'The largest connected part of the ±25 NM band between 32.5°S and 36°S that is outside both the mapped ATSB 2014–17 coverage and the traced Ocean Infinity 2018 coverage. It is also inside the approximate 2025–27 target zone and inside CSIRO’s 2016 “near 35°S” drift band (34.5–35.5°S).',
            [
                'Set subtraction: (7th-arc ±25 NM band ∩ 32.5–36°S) − (ATSB 2014–17 coverage ∪ Ocean Infinity 2018 coverage), in a local km grid. This is the largest connected residual: 231 km², or 0.46% of the 50,732 km² priority window (all mapped gaps together are 598 km², 1.18%).',
                'It lies inside the area the ATSB’s 2016 First Principles Review called the highest-likelihood remaining area, and within the latitude range (33–36°S) of Ocean Infinity’s current 2025–27 target.',
                'It is consistent with CSIRO’s Part I drift result (“near 35°S”, 34.5–35.5°S) and sits 16.7 km from CSIRO’s lower-likelihood west-of-arc point 34.7°S 92.6°E.',
            ],
            [
                'Inside the official FPR 2016 priority window (32.5–36°S).',
                'Inside the approximate 2025–27 target zone (100% of polygon).',
                'Inside CSIRO’s 2016 near-35°S band.',
                'Outside mapped ATSB 2014–17 and Ocean Infinity 2018 coverage (231 km²).',
                '16.7 km from CSIRO’s west-of-arc point (a).',
            ],
            [
                'The coverage layers are simplified/traced; a data holiday or mapping edge in the source maps cannot be excluded.',
                'No physical evidence places wreckage here.',
                'CSIRO’s preferred point (35.6°S 92.8°E) is 87 km to the south-east and lies inside mapped 2018 coverage.',
            ],
            'Component of (band ∩ 32.5–36°S) − (ATSB ∪ OI 2018); area and distances in local km grid.',
            ['ATSB2016FPR', 'ATSB2017', 'GEOSCIENCE', 'OPENMAP', 'CSIRO2016', 'CSIRO2017', 'MOT20260306'],
        ),
        (
            'gap-west', '02', 'West-flank unsearched gap', 'West gap', fpr_comps[1],
            'A 212 km² unsearched strip on the western side of the band at 35.4°S, also inside the 2016 priority window and the approximate 2025–27 target zone. Its centre is 18.0 km from CSIRO’s lower-likelihood west-of-arc point 35.3°S 91.8°E.',
            [
                'Same set subtraction as the central gap: the second-largest connected residual inside the FPR 2016 window. It sits inside the band, inside 32.5–36°S and inside the approximate 2025–27 target zone.',
                'It is the residual closest to CSIRO’s lower-likelihood west-of-arc point (b) at 35.3°S 91.8°E (18.0 km).',
                'It lies just north of the 2014–17 DSTG search latitude band (36.1–39.5°S) and within CSIRO’s broader prospective range north of 36°S.',
            ],
            [
                'Inside the official FPR 2016 priority window.',
                'Inside the approximate 2025–27 target zone (91% of polygon).',
                'Outside mapped ATSB 2014–17 and Ocean Infinity 2018 coverage (212 km²).',
                '18.0 km from CSIRO’s west-of-arc point (b).',
            ],
            [
                'Coverage layers are simplified/traced; a mapping gap cannot be excluded.',
                'CSIRO’s preferred point is 102 km away; the west points carry lower likelihood in CSIRO’s analysis.',
                'No physical evidence places wreckage here.',
            ],
            'Component of (band ∩ 32.5–36°S) − (ATSB ∪ OI 2018); area and distances in local km grid.',
            ['ATSB2016FPR', 'ATSB2017', 'GEOSCIENCE', 'OPENMAP', 'CSIRO2016', 'CSIRO2017', 'MOT20260306'],
        ),
        (
            'gap-east', '03', 'East-central unsearched gap', 'East gap', fpr_comps[2],
            'The third-largest unsearched residual in the 2016 priority window: 103 km² at 34.8°S, 15.3 km from CSIRO’s west-of-arc point (a) and inside the approximate 2025–27 target zone.',
            [
                'Same set subtraction. With the central gap it forms a pair of residual strips near CSIRO’s west-of-arc point (a) at 34.7°S 92.6°E.',
                'Inside the 2016 FPR window and within the current target latitude range; 100% of the polygon lies inside the approximate 2025–27 zone.',
            ],
            [
                'Inside the official FPR 2016 priority window.',
                'Inside the approximate 2025–27 target zone (100% of polygon).',
                'Outside mapped ATSB 2014–17 and Ocean Infinity 2018 coverage (103 km²).',
                '15.3 km from CSIRO’s west-of-arc point (a).',
            ],
            [
                'Smaller than the other two priority gaps; the remainder of the 2016 residual is 51 km² in fragments below 50 km².',
                'Coverage layers are simplified/traced; a mapping gap cannot be excluded.',
                'No physical evidence places wreckage here.',
            ],
            'Component of (band ∩ 32.5–36°S) − (ATSB ∪ OI 2018); area and distances in local km grid.',
            ['ATSB2016FPR', 'ATSB2017', 'GEOSCIENCE', 'OPENMAP', 'CSIRO2016', 'CSIRO2017', 'MOT20260306'],
        ),
    ]

    for sid, num, name, short, geom, summary, basis, for_, against, calc, sources in gap_defs:
        m = polygon_metrics(geom)
        sites.append({
            'id': sid, 'num': num, 'name': name, 'short': short,
            'kind': 'derived gap', 'confidence': 'B', 'confidenceLabel': 'B · Official priority',
            'color': '#ffd166', 'summary': summary, 'selectionBasis': basis,
            'evidenceFor': for_, 'evidenceAgainst': against, 'calculation': calc,
            'sources': sources, 'metrics': m, 'geom': geom,
        })

    # ---- 04: CSIRO preferred point + 50 km east-of-arc zone ----
    m = polygon_metrics(csiro_zone, exclude=('csiro-best',))
    m['publishedPoint'] = [92.8, -35.6]
    m['publishedPointInsideMappedSearch'] = True
    sites.append({
        'id': 'csiro-best', 'num': '04', 'name': 'CSIRO 2017 · most likely impact point', 'short': 'CSIRO best',
        'kind': 'published estimate', 'confidence': 'C', 'confidenceLabel': 'C · Published estimate · area searched',
        'color': '#b39bff',
        'summary': 'CSIRO’s ocean-drift study names 35.6°S, 92.8°E as the most likely impact location, with other locations within about 50 km essentially parallel to the 7th arc east of it also “certainly possible”. The published point lies inside mapped Ocean Infinity 2018 coverage, and 99.9% of the derived 50 km zone lies inside mapped ATSB 2014–17 plus Ocean Infinity 2018 coverage.',
        'selectionBasis': [
            'Picked because it is the official, peer-reviewed CSIRO drift estimate (Part III, 2017), obtained by back-drifting objects in four Pleiades images of 23 March 2014 with the BRAN ocean model and combining the result with the Part I evidence (flaperon arrival, other debris timing, and the negative surface search).',
            'The zone drawn here is a derived 50 km buffer around the published point, clipped to the ±25 NM band and to the east side of the 7th arc. It visualises CSIRO’s stated “within about 50 km” caveat; it is not a published probability contour.',
            'It is marked C, not B, because the estimate is conditional on unverified objects in satellite imagery and the location is almost entirely inside mapped ATSB 2014–17 plus Ocean Infinity 2018 coverage, which found nothing. The point does lie inside the 2016 FPR latitude window (32.5–36°S), but it is a drift-based estimate, not an official priority-area finding.',
        ],
        'evidenceFor': [
            'Official, peer-reviewed CSIRO drift estimate; compatible with flaperon and other debris arrival times.',
            'The published point lies inside the ±25 NM band, 41.1 km east of the ATSB reference 7th arc, and inside the 32.5–36°S FPR window.',
            'The derived 50 km zone is 100% inside the approximate 2025–27 target zone.',
        ],
        'evidenceAgainst': [
            'The published point is inside mapped Ocean Infinity 2018 coverage; 99.9% of the derived 50 km zone is inside mapped ATSB + OI 2018 coverage, and no wreckage was found.',
            'Conditional on the Pleiades satellite-image objects being MH370 debris; none has been identified.',
            'Derived from a drift model: CSIRO itself says other nearby locations east of the arc are also possible.',
        ],
        'calculation': 'Published point (35.6°S, 92.8°E); derived zone = 50 km buffer ∩ band ∩ east-of-arc half-plane.',
        'sources': ['CSIRO2017', 'CSIRO2016', 'ATSB2016FPR', 'ATSB2017', 'OPENMAP', 'MOT20260306'],
        'geom': csiro_zone,
        'metrics': m,
    })

    # ---- 05-06: CSIRO west-of-arc lower-likelihood points ----
    for sid, num, name, short, lon, lat, desc, against in [
        (
            'csiro-west-a', '05', 'CSIRO 2017 · west-of-arc alternative (a)', 'CSIRO west (a)', 92.6, -34.7,
            'A lower-likelihood CSIRO point west of the 7th arc at 34.7°S, 92.6°E. It sits inside the ±25 NM band and inside mapped Ocean Infinity 2018 coverage. The published point is 16.7 km from the central gap and 15.3 km from the east-central gap.',
            [
                'Published point is inside mapped Ocean Infinity 2018 coverage (no find).',
                'CSIRO labels it lower likelihood than 35.6°S 92.8°E.',
                'No wreckage has been located at or near the point.',
            ],
        ),
        (
            'csiro-west-b', '06', 'CSIRO 2017 · west-of-arc alternative (b)', 'CSIRO west (b)', 91.8, -35.3,
            'The second lower-likelihood CSIRO point west of the 7th arc, at 35.3°S, 91.8°E. It lies inside the ±25 NM band and inside mapped Ocean Infinity 2018 coverage; its nearest derived candidate gap is 18.0 km away.',
            [
                'Published point is inside mapped Ocean Infinity 2018 coverage (no find).',
                'CSIRO labels it lower likelihood than 35.6°S 92.8°E.',
                'No wreckage has been located at or near the point.',
            ],
        ),
    ]:
        m = point_metrics(lon, lat)
        m['nearbyEstimates'] = nearby(proj(Point(lon, lat)), exclude=(sid.replace('csiro-', 'csiro-'),))
        # ensure key gaps are described in text; nearest estimate list is still useful
        sites.append({
            'id': sid, 'num': num, 'name': name, 'short': short,
            'kind': 'published estimate', 'confidence': 'C', 'confidenceLabel': 'C · Published estimate · point searched',
            'color': '#b39bff', 'summary': desc,
            'selectionBasis': [
                'Named in CSIRO’s 2017 Part III ocean-drift study as a lower-likelihood location west of the 7th arc, alongside its preferred point at 35.6°S 92.8°E.',
                'Marked C because it is a conditional drift estimate and the point lies inside mapped search coverage that found nothing.',
            ],
            'evidenceFor': [
                'Published peer-reviewed CSIRO drift estimate (lower-likelihood branch).',
                'Inside the ±25 NM band and inside the 32.5–36°S FPR window.',
            ],
            'evidenceAgainst': against,
            'calculation': 'Published coordinate from CSIRO Part III; membership/distance computed in local km grid.',
            'sources': ['CSIRO2017', 'ATSB2017', 'OPENMAP'],
            'geom': proj(Point(lon, lat)),
            'metrics': m,
        })

    # ---- 07: Ulich et al. 1-sigma ellipse ----
    m = polygon_metrics(ulich, exclude=('ulich',))
    m['publishedPoint'] = [93.7875, -34.2342]
    sites.append({
        'id': 'ulich-ellipse', 'num': '07', 'name': 'Ulich et al. 2020 · 1σ resting-place ellipse', 'short': 'Ulich 1σ',
        'kind': 'published estimate', 'confidence': 'C', 'confidenceLabel': 'C · Published estimate · area searched',
        'color': '#b39bff',
        'summary': 'An independent flight-model estimate: best point 34.2342°S, 93.7875°E on the authors’ 20,000 ft 7th-arc variant, with a published 1σ ellipse of 19.2 NM along the arc by 16.3 NM across it. 99.94% of the ellipse lies inside mapped ATSB + Ocean Infinity 2018 coverage.',
        'selectionBasis': [
            'Picked because it is a published, fully specified independent flight-dynamics estimate: fuel, Boeing 777 performance, weather and BTO/BFO fits give a great-circle path ending on the 7th arc at 00:19:29 UTC at 20,000 ft.',
            'The polygon is the published 1σ ellipse (19.2 NM along the arc, 16.3 NM across), not a derived probability contour. The 98% zone A1 is much larger (23,050 km²) and extends beyond the ±25 NM band.',
            'Marked C because it is independent and not peer-reviewed, uses a 20,000 ft arc variant and the 7th-arc band actually searched (ATSB 2014–17) covers 99.94% of the 1σ ellipse without finding wreckage.',
        ],
        'evidenceFor': [
            'Independent, quantitative flight model with an exact published point and 1σ ellipse.',
            'Ellipse lies inside the ±25 NM band, the FPR latitude window and the approximate 2025–27 target zone.',
        ],
        'evidenceAgainst': [
            'Not peer-reviewed; independent analysis, not an official finding.',
            '99.94% of the 1σ ellipse is inside mapped ATSB + OI 2018 coverage; the point itself is inside mapped ATSB 2014–17 coverage.',
            'Uses the 20,000 ft variant of the 7th arc; the official ATSB reference arc is drawn at 40,000 ft.',
        ],
        'calculation': 'Published 1σ ellipse polygon from Ulich et al. (2020); coverage/area computed in local km grid.',
        'sources': ['ULICH2020', 'ATSB2017', 'OPENMAP', 'MOT20260306'],
        'geom': ulich,
        'metrics': m,
    })

    # ---- 08: Nesterov 28-30S corridor ----
    m = polygon_metrics(nesterov, exclude=('ulich',))
    m['broadBandAreaKm2'] = round(nesterov_broad.area, 1)
    m['broadBandResidualKm2'] = round(nesterov_broad.difference(prev).area, 1)
    sites.append({
        'id': 'nesterov-28-30', 'num': '08', 'name': 'Nesterov 2018 · 28–30°S corridor', 'short': 'Nesterov 28–30',
        'kind': 'published estimate', 'confidence': 'C', 'confidenceLabel': 'C · Published estimate · largely searched',
        'color': '#b39bff',
        'summary': 'A peer-reviewed independent drift study puts the most likely stretch of the 7th arc at 25.5–30.5°S, with 28–30°S “most promising”. The derived 28–30°S band segment is 23,574 km², but 87.2% of it lies inside mapped Ocean Infinity 2018 coverage and only 3,015 km² remains outside mapped 2014–17/2018 coverage.',
        'selectionBasis': [
            'Picked because it is the only peer-reviewed independent drift study in the atlas that argues for a substantially different latitude from CSIRO: forward drift of 50,000 particles from 40 origins on the 7th arc, scored against the 2014 aerial search, barnacle temperature history and debris finds, favours 25.5–30.5°S, especially 28–30°S.',
            'The polygon is band ∩ the published 28–30°S latitude interval; it is a derived visual footprint, not a boundary published by Nesterov. The broader quoted range is 25.5–30.5°S (57,420 km², 70.4% inside mapped coverage).',
            'Marked C: peer-reviewed but not adopted by the official search, contradicted by CSIRO and by the official assessment that the 2014 surface search makes seafloor north of about 32.5°S unlikely to be successful. The 28–30°S segment is also mostly covered by the traced OI 2018 layer.',
        ],
        'evidenceFor': [
            'Peer-reviewed independent drift model (Ocean Science, 2018).',
            'Independent of the official CSIRO model and uses the 2014 aerial search and barnacle evidence.',
        ],
        'evidenceAgainst': [
            '87.2% of the 28–30°S band segment is inside mapped OI 2018 coverage; only 3,015 km² is outside mapped 2014–17/2018 coverage.',
            'Outside the ATSB 2016 priority window (32.5–36°S) and outside the approximate 2025–27 target zone.',
            'The ATSB says the 2014 surface search adds weight to the view that seafloor north of 32.5°S is unlikely to be successful; CSIRO disagrees with the study’s latitude.',
        ],
        'calculation': 'Derived polygon = ±25 NM band ∩ 28–30°S; coverage from ATSB ∪ OI 2018.',
        'sources': ['NESTEROV2018', 'ATSB2017', 'CSIRO2017', 'OPENMAP', 'GEOSCIENCE'],
        'geom': nesterov,
        'metrics': m,
    })

    # ---- 09: southern unsearched gap ----
    m = polygon_metrics(south_comps[0])
    sites.append({
        'id': 'gap-south', 'num': '09', 'name': 'Southern unsearched gap (36–39.5°S)', 'short': 'Southern gap',
        'kind': 'derived gap', 'confidence': 'D', 'confidenceLabel': 'D · Low confidence / unverified',
        'color': '#9fb0bd',
        'summary': 'A 2,089 km² connected residual of the ±25 NM band between 36°S and 39.5°S, outside mapped ATSB and Ocean Infinity 2018 coverage. It is the largest geometric gap in the official 2014–17 search latitude range, but it lies south of the 2016 priority window and outside the current target zone.',
        'selectionBasis': [
            'Picked out by the same set subtraction: (band ∩ 36–39.5°S) − (ATSB 2014–17 ∪ OI 2018). It is the largest residual (2,089 km²) in the southern part of the band, at 39.1–39.5°S near 85°E.',
            'Marked D because the ATSB 2016 First Principles Review had already moved the highest-probability area north to 32.5–36°S; the review and CSIRO drift work argue against the far south, and the 2014–17 search had covered 36–39.5°S to high confidence apart from data gaps.',
            'It may be a coverage boundary / data-holiday artefact in the simplified official and traced polygons: the layer cannot distinguish a genuine unsearched hole from a mapping edge.',
        ],
        'evidenceFor': [
            'Inside the ±25 NM band and inside the latitude range searched in 2014–17.',
            'Outside mapped ATSB 2014–17 and OI 2018 coverage (2,089 km²).',
        ],
        'evidenceAgainst': [
            'Outside the 2016 FPR priority window and the 2025–27 target latitude range.',
            'The ATSB and CSIRO analyses favour latitudes north of here; CSIRO notes debris from south of 39°S would likely reach Australia.',
            'Likely to be partly an artefact of simplified coverage boundaries.',
        ],
        'calculation': 'Largest component of (band ∩ 36–39.5°S) − (ATSB ∪ OI 2018).',
        'sources': ['ATSB2016FPR', 'ATSB2017', 'GEOSCIENCE', 'OPENMAP', 'CSIRO2017'],
        'geom': south_comps[0],
        'metrics': m,
    })

    # ---- 10-11: low-confidence independent points ----
    for sid, num, name, short, lon, lat, summary, basis, for_, against, calc, sources in [
        (
            'blelly-35-7', '10', 'Blelly & Marchand 2023 · 35.7°S zone', 'Blelly', 93.03, -35.70,
            'An independent piloted-trajectory hypothesis putting impact near 35.70°S, 93.03°E (published as a small zone around that mid-point). The point lies about 63 km east of the ATSB reference 7th arc, outside the ±25 NM band, though inside the approximate 2025–27 envelope.',
            [
                'Picked because it is a recent published independent estimate close to CSIRO’s preferred point (about 24 km away) and inside the approximate 2025–27 target envelope.',
                'Marked D: it assumes a piloted trajectory ending in a controlled glide and ditching — a scenario not supported by the official record — and its published point is outside the official ±25 NM band.',
            ],
            [
                'Independent published estimate; close to the CSIRO preferred point and inside the approximate 2025–27 envelope.',
                'Outside mapped ATSB 2014–17 and OI 2018 coverage.',
            ],
            [
                'Assumes a piloted glide and controlled ditching; no official evidence supports pilot input.',
                'Outside the official ±25 NM band (63.4 km from the ATSB reference arc).',
                'Not peer-reviewed; low confidence.',
            ],
            'Published point 35.70°S 93.03°E; distance/membership in local km grid. No boundary published.',
            ['BLELLY2023', 'ATSB2017', 'CSIRO2017'],
        ),
        (
            'hardy-39-4', '11', 'Hardy 2015 · beyond-arc glide point', 'Hardy', 87.1055556, -39.3794444,
            'Capt. Simon Hardy’s published point S39°22′46″ E087°06′20″ (39.3794°S, 87.1056°E), about 65 km beyond the ±25 NM band on a glide beyond the 7th arc. The point lies inside mapped ATSB 2014–17 coverage.',
            [
                'Picked because it is a published independent glide hypothesis, listed in the atlas’s estimates layer for completeness: a constant-heading track between arcs 4 and 6 extended to the 7th arc, with a final descent/glide beyond it.',
                'Marked D: low confidence, no formal paper, beyond the ±25 NM band, and inside mapped ATSB 2014–17 coverage. The ATSB said in 2016 that Hardy’s proposed location had been part of the search area since August 2014.',
            ],
            [
                'A published independent hypothesis with an explicit coordinate.',
            ],
            [
                'Outside the ±25 NM band (65.4 km from the ATSB reference arc).',
                'Inside mapped ATSB 2014–17 coverage (no find).',
                'No formal paper; the 7th arc is treated as an SDU reboot rather than the impact; low confidence.',
            ],
            'Published coordinate converted from S39°22′46″ E087°06′20″; distance/membership in local km grid.',
            ['HARDY2015', 'ATSB2017', 'OPENMAP'],
        ),
    ]:
        m = point_metrics(lon, lat)
        m['nearbyEstimates'] = nearby(proj(Point(lon, lat)), exclude=('blelly',) if sid == 'blelly-35-7' else ('hardy',))
        sites.append({
            'id': sid, 'num': num, 'name': name, 'short': short,
            'kind': 'published estimate', 'confidence': 'D', 'confidenceLabel': 'D · Low confidence / unverified',
            'color': '#9fb0bd', 'summary': summary, 'selectionBasis': basis,
            'evidenceFor': for_, 'evidenceAgainst': against, 'calculation': calc,
            'sources': sources, 'geom': proj(Point(lon, lat)), 'metrics': m,
        })

    # ---- GeoJSON output ----
    site_features = []
    for s in sites:
        props = {
            'id': s['id'], 'num': s['num'], 'name': s['name'], 'short': s['short'],
            'kind': s['kind'], 'confidence': s['confidence'], 'confidenceLabel': s['confidenceLabel'],
            'color': s['color'], 'geometryClass': s['metrics']['geometryClass'],
            'center': s['metrics']['center'],
            'areaKm2': s['metrics']['areaKm2'],
        }
        site_features.append(feature_out(unproj(s['geom']), props))

    context_features = [
        feature_out(unproj(fpr), {
            'kind': 'priority-window', 'layer': 'crash-priority',
            'name': 'FPR 2016 priority window',
            'what': 'ATSB First Principles Review 2016: highest-likelihood remaining area',
            'detail': 'The ±25 NM band around the 7th arc between 32.5°S and 36°S (50,732 km²). The review described a remaining area of approximately 25,000 km² (after the 2014–17 search) in this window as having the highest likelihood of containing MH370. This outline is derived by clipping the band.',
            'method': 'derived', 'area_km2': round(fpr.area, 1),
            'source': 'ATSB, MH370 — First Principles Review (20 December 2016), pp. 3, 23 & Figure 14; ATSB Operational Search final report (2017)',
            'note': 'Outline derived from the atlas 7th-arc band; coordinates of the review’s exact residual area were not published as a vector.',
            'licence': 'CC BY 4.0',
        }),
    ]

    json.dump({'type': 'FeatureCollection', 'features': site_features},
              open(DATA / 'crash-sites.geojson', 'w'), ensure_ascii=False, separators=(',', ':'))
    json.dump({'type': 'FeatureCollection', 'features': context_features},
              open(DATA / 'crash-context.geojson', 'w'), ensure_ascii=False, separators=(',', ':'))

    # ---- Data JSON (strip geometry) ----
    out_sites = []
    for s in sites:
        d = {k: v for k, v in s.items() if k != 'geom'}
        out_sites.append(d)

    crash_data = {
        'meta': {
            'title': 'MH370 candidate crash sites',
            'generated': '2027-01-01',
            'method': 'Geometric candidate construction from published constraints, not a probability model. All areal and distance calculations use a local equirectangular grid centred on 35°S, 92°E (111.32 km/° lon, 110.57 km/° lat). Coverage = union of the simplified official ATSB 2014–17 layer and the traced Ocean Infinity 2018 layer. Original inputs are the atlas public/data layers.',
            'warning': 'No confirmed crash site exists. Grade A is empty. Grades describe consistency with published constraints and search status, not the probability that wreckage is present.',
            'reproducibility': 'scripts/build_crash_candidates.py',
            'dataCurrent': '1 January 2027',
        },
        'confidence': {
            'A': {
                'label': 'Confirmed', 'color': '#84e39b', 'count': 0,
                'definition': 'Wreckage located and its position verified.',
                'note': 'No confirmed MH370 crash site exists. No site in this chapter is grade A.',
            },
            'B': {
                'label': 'Official priority', 'color': '#ffd166', 'count': 3,
                'definition': 'Inside the official 2016 First Principles Review priority window (32.5–36°S within ±25 NM of the 7th arc) and the approximate 2025–27 target zone, and outside mapped ATSB 2014–17 / Ocean Infinity 2018 coverage.',
                'note': 'This marks consistency with official constraints and an absence from mapped search coverage. It is not a probability and not a confirmed location.',
            },
            'C': {
                'label': 'Published estimate', 'color': '#b39bff', 'count': 5,
                'definition': 'Named in a published official, peer-reviewed or independent analysis, but conditional, contradicted by other evidence, and/or largely inside areas already searched without success.',
                'note': 'Includes CSIRO’s preferred drift point, its two lower-likelihood west-of-arc points, the Ulich et al. flight-model ellipse and the Nesterov drift corridor.',
            },
            'D': {
                'label': 'Low confidence / unverified', 'color': '#9fb0bd', 'count': 3,
                'definition': 'Outside the official priority window, a low-confidence independent hypothesis, or a derived gap in a lower-priority part of the band.',
                'note': 'Includes the southern unsearched gap, the Blelly & Marchand piloted-glide point and Hardy’s beyond-arc point.',
            },
        },
        'checks': [
            {'id': 'band', 'label': '±25 NM band around 7th arc', 'value': '302,948 km²', 'note': 'Derived polygon, 20–42°S. Contains 99% of DSTG end-points per ATSB 2016.'},
            {'id': 'atsb', 'label': 'ATSB 2014–17 coverage layer', 'value': '123,600 km²', 'note': 'Simplified official coverage (>120,000 km² reported).'},
            {'id': 'oi18', 'label': 'Ocean Infinity 2018 traced layer', 'value': '102,356 km²', 'note': 'Traced from Malaysian update maps; reported >112,000 km² covered overall.'},
            {'id': 'union', 'label': 'Mapped coverage union', 'value': '223,417 km²', 'note': 'ATSB ∪ OI 2018, overlaps counted once.'},
            {'id': 'fpr', 'label': 'FPR 2016 priority window', 'value': '50,732 km²', 'note': 'Derived: band ∩ 32.5–36°S. Official remaining area was ≈25,000 km² after the 2014–17 search.'},
            {'id': 'fpr-res', 'label': 'Residual inside FPR window', 'value': '598 km²', 'note': 'Outside mapped ATSB/OI 2018 coverage: 1.18% of the window. Three components ≥50 km² total 547 km²; 51 km² in smaller fragments.'},
            {'id': 'oi25', 'label': 'OI 2025–27 approximate envelope', 'value': '79,125 km²', 'note': 'Drawn ±45 NM about 33–36°S; the actual ≈15,000 km² target and survey lines are not published as a map.'},
            {'id': 'oi25-res', 'label': 'Within band and outside prior coverage', 'value': '571 km²', 'note': 'Almost all of it is the three priority gaps (547 km²) plus 24 km² of fragments; 26,217 km² of the wider envelope lies outside prior coverage.'},
            {'id': 'south-res', 'label': 'Residual 36–39.5°S', 'value': '2,098 km²', 'note': 'Dominated by one gap of 2,089 km² at 39.1–39.5°S, 84.4–85.5°E.'},
            {'id': 'nest', 'label': 'Nesterov 28–30°S segment', 'value': '23,574 km²', 'note': '23,574 km² band segment; 87.2% inside mapped coverage; 3,015 km² outside.'},
            {'id': 'csiro', 'label': 'CSIRO 50 km zone (derived)', 'value': '4,403 km²', 'note': '50 km buffer clipped to band and east of arc; 99.9% inside mapped coverage.'},
            {'id': 'ulich', 'label': 'Ulich 1σ ellipse', 'value': '3,240 km²', 'note': 'Published ellipse; 99.94% inside mapped coverage.'},
        ],
        'constraints': [
            {
                'id': 'arc7', 'title': '7th arc and ±25 NM band', 'status': 'hard geometric constraint',
                'text': 'The 00:19:29 UTC BTO ring fixes distance from Inmarsat-3 F1, not position along it. The band contains 99% of DSTG end-point estimates. Every candidate here lies on or near this ring; the two low-confidence glide points (Blelly, Hardy) fall outside it and are graded D.',
                'sources': ['ASHTON2015', 'ATSB2016FPR', 'OPENMAP'],
            },
            {
                'id': 'fpr', 'title': 'ATSB First Principles Review 2016', 'status': 'official priority',
                'text': 'After the 2014–17 seafloor search, the review identified an area of less than 25,000 km² north of the searched zone — roughly 32.5–36°S within 25 NM of the arc — as having the highest likelihood of containing MH370.',
                'sources': ['ATSB2016FPR', 'ATSB2017'],
            },
            {
                'id': 'search', 'title': 'Mapped sonar coverage', 'status': 'negative evidence',
                'text': 'ATSB 2014–17 covered more than 120,000 km² to high confidence; Ocean Infinity 2018 reported more than 112,000 km². The traced 2018 layer covers most of the 2016 priority window, leaving only 598 km² in mapped gaps.',
                'sources': ['ATSB2017', 'GEOSCIENCE', 'OPENMAP', 'OI2026'],
            },
            {
                'id': 'oi25', 'title': 'Ocean Infinity 2025–27', 'status': 'ongoing official search',
                'text': 'A target of about 15,000 km² between 33°S and 36°S was approved. About 7,571 km² had been surveyed by 23 January 2026; the remaining 7,428.54 km² is under contract to 30 June 2027 and the search resumed on 6 December 2026. The exact target and survey lines have not been published as a map.',
                'sources': ['MOT20260306', 'MOT20260629', 'MOT20251207'],
            },
            {
                'id': 'surface', 'title': '2014 surface search', 'status': 'latitude weighting',
                'text': 'The ATSB states that the northward move of the surface search on 28 March 2014 gave a high probability of detecting debris if the impact had been between about 26°S and 32.5°S, adding weight to the view that seafloor north of about 32.5°S is unlikely to be successful.',
                'sources': ['ATSB2017'],
            },
            {
                'id': 'drift', 'title': 'Ocean-drift studies', 'status': 'conflicting model evidence',
                'text': 'CSIRO’s official drift analysis favours 35.6°S 92.8°E (within about 50 km east of the arc, conditional on satellite-image objects). Nesterov’s peer-reviewed independent study favours 25.5–30.5°S, most promising 28–30°S. The two disagree; neither is treated as a location.',
                'sources': ['CSIRO2016', 'CSIRO2017', 'NESTEROV2018'],
            },
            {
                'id': 'acoustic', 'title': 'Acoustic detections, April 2014', 'status': 'discounted',
                'text': 'Detections near 21°S were not confirmed as beacon signals; the ATSB discounted the vicinity of the acoustic detections as the final location, and the nearby oil slick was not aircraft fuel or hydraulic fluid.',
                'sources': ['ATSB2017'],
            },
            {
                'id': 'wspr', 'title': 'WSPR radio-propagation claims', 'status': 'not used',
                'text': 'The ATSB stated in 2022 that WSPR propagation data and associated analysis do not provide sufficient evidence to determine a location for MH370. Such claims are excluded from the candidate construction.',
                'sources': ['ATSB2022'],
            },
        ],
        'limitations': [
            'There is no confirmed crash site. This chapter maps candidate regions where published constraints allow the wreckage to be; it does not locate the aircraft.',
            'Grades B, C and D are chapter-specific, not the atlas-wide evidence vocabulary. They combine provenance, consistency with official constraints and search outcome. They are not probabilities.',
            'The residual gaps are only as good as the coverage layers. ATSB 2014–17 is simplified official coverage; Ocean Infinity 2018 is traced from update maps at about 1 km per pixel. Sub-pixel data gaps and small holes inside shaded areas cannot be seen.',
            'The 2025–27 target (~15,000 km²) and its 2025–26 survey lines have not been published as a map. The drawn zone is an approximate ±45 NM envelope; candidate gaps inside it are derived from older layers, not from the current survey.',
            'CSIRO’s estimate is conditional on objects in 23 March 2014 satellite imagery that may be man-made debris but have never been identified as MH370.',
            'Independent estimates (Ulich, Blelly & Marchand, Hardy, Nesterov) differ in assumptions and are not official findings. They are included because they are published and spatially explicit, not because the atlas endorses them.',
            'No bathymetry, search-effort quality, sonar detection-probability surface or probability density was used to weight the candidates. Areas are geometric; distances are planar approximations.',
        ],
        'sites': out_sites,
    }
    json.dump(crash_data, open(DATA / 'crash-data.json', 'w'), ensure_ascii=False, indent=2)

    # ---- Console summary ----
    print('Wrote', len(site_features), 'candidate sites,', len(context_features), 'context features')
    for s in out_sites:
        m = s['metrics']
        print(f"  {s['num']} {s['id']:16s} {s['confidence']}  {s['name']}  "
              f"area={m.get('areaKm2')} cov={m.get('coveragePct')} resid={m.get('residualKm2')} "
              f"distArc={m['distArcKm']} nearby={m['nearbyEstimates'][0]['name']} {m['nearbyEstimates'][0]['distanceKm']}km")


if __name__ == '__main__':
    main()
