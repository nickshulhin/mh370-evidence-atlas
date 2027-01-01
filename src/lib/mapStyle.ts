import type { StyleSpecification } from 'maplibre-gl';

/**
 * Basemap stack (all key-free):
 *  - OpenFreeMap "Fiord" vector style (OpenMapTiles / © OpenStreetMap contributors) supplies land, coastlines,
 *    boundaries and place labels.
 *  - GEBCO WMS supplies colour-shaded seabed relief for the "Seabed relief" basemap.
 *  - NASA GIBS Blue Marble (shaded relief + bathymetry) supplies the "Satellite / Blue Marble" basemap.
 *  - "Night chart" re-tints the same vector style with opaque dark water and no raster.
 * The previous Esri/CARTO raster endpoints were removed: in 2026 they watermark tiles without an API key.
 */

const OPENFREEMAP_FIORD = 'https://tiles.openfreemap.org/styles/fiord';

const GEBCO_TILES =
  'https://wms.gebco.net/mapserv?service=WMS&request=GetMap&version=1.1.1&layers=GEBCO_LATEST&styles=&format=image/jpeg&srs=EPSG:3857&bbox={bbox-epsg-3857}&width=512&height=512&transparent=false';

const BLUEMARBLE_TILES =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';

let cachePromise: Promise<StyleSpecification> | null = null;

async function buildStyle(): Promise<StyleSpecification> {
  const res = await fetch(OPENFREEMAP_FIORD);
  if (!res.ok) throw new Error(`Basemap style failed: HTTP ${res.status}`);
  const style: any = await res.json();

  style.sources['gebco-relief'] = {
    type: 'raster',
    tiles: [GEBCO_TILES],
    tileSize: 512,
    maxzoom: 10,
    attribution: 'GEBCO Compilation Group (2026) GEBCO 2026 Grid',
  };
  style.sources['nasa-bluemarble'] = {
    type: 'raster',
    tiles: [BLUEMARBLE_TILES],
    tileSize: 256,
    maxzoom: 8,
    attribution: 'NASA Blue Marble: Shaded Relief and Bathymetry (NASA EOSDIS GIBS)',
  };

  const bg = style.layers.find((l: any) => l.type === 'background');
  if (bg) bg.paint = { ...(bg.paint ?? {}), 'background-color': '#0b1a24' };

  const insertAt = style.layers.findIndex((l: any) => l.type !== 'background') + 1;
  style.layers.splice(
    insertAt,
    0,
    {
      id: 'base-gebco',
      type: 'raster',
      source: 'gebco-relief',
      paint: {
        'raster-opacity': 0.9,
        'raster-saturation': -0.48,
        'raster-contrast': 0.14,
        'raster-brightness-max': 0.4,
        'raster-fade-duration': 220,
      },
    },
    {
      id: 'base-bluemarble',
      type: 'raster',
      source: 'nasa-bluemarble',
      paint: {
        'raster-opacity': 0,
        'raster-saturation': -0.34,
        'raster-contrast': 0.16,
        'raster-brightness-max': 0.56,
        'raster-fade-duration': 220,
      },
    },
  );

  for (const layer of style.layers) {
    // The hosted Fiord style references a sprite icon ("circle-11") that is absent from its sprite sheet.
    if (layer.id === 'place_town' && layer.layout?.['icon-image']) {
      delete layer.layout['icon-image'];
      layer.layout['text-anchor'] = 'center';
    }
    if (layer.type === 'fill' && layer['source-layer'] === 'water') {
      layer.paint = {
        ...(layer.paint ?? {}),
        'fill-color': '#06131e',
        'fill-opacity': 0.62,
      };
    }
    if (layer.type === 'symbol') {
      const paint = layer.paint ?? {};
      if (typeof paint['text-halo-color'] === 'string') paint['text-halo-color'] = '#06111a';
      if (typeof paint['text-color'] === 'string') paint['text-color'] = '#9fb7c8';
      layer.paint = paint;
    }
  }
  return style as StyleSpecification;
}

export function loadBasemapStyle(): Promise<StyleSpecification> {
  if (!cachePromise) cachePromise = buildStyle();
  return cachePromise;
}

/** Per-basemap paint switches applied at runtime. */
export const BASEMAP_SETTINGS: Record<
  string,
  {
    gebco: number;
    bluemarble: number;
    background: string;
    waterColor: string;
    waterOpacity: number;
  }
> = {
  relief: {
    gebco: 0.9,
    bluemarble: 0,
    background: '#07141e',
    waterColor: '#06131e',
    waterOpacity: 0.62,
  },
  satellite: {
    gebco: 0,
    bluemarble: 0.82,
    background: '#06121a',
    waterColor: '#06131e',
    waterOpacity: 0,
  },
  night: {
    gebco: 0,
    bluemarble: 0,
    background: '#08141d',
    waterColor: '#06111a',
    waterOpacity: 1,
  },
};
