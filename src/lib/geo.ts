/** Small geographic helpers (WGS84, spherical approximation adequate at these scales). */

const R_KM = 6371.0088;
const rad = Math.PI / 180;

export function haversineKm(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees clockwise from true north. */
export function bearingDeg(a: [number, number], b: [number, number]): number {
  const [lon1, lat1] = a;
  const [lon2, lat2] = b;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x =
    Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
    Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

export function compass16(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function formatLatLon(lat: number, lon: number, digits = 2): string {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(digits)}°${ns}  ${Math.abs(lon).toFixed(digits)}°${ew}`;
}

/** Destination point given start, bearing and distance (km). */
export function destination(a: [number, number], bearing: number, km: number): [number, number] {
  const [lon1, lat1] = a;
  const d = km / R_KM;
  const br = bearing * rad;
  const lat2 = Math.asin(Math.sin(lat1 * rad) * Math.cos(d) + Math.cos(lat1 * rad) * Math.sin(d) * Math.cos(br));
  const lon2 =
    lon1 * rad +
    Math.atan2(
      Math.sin(br) * Math.sin(d) * Math.cos(lat1 * rad),
      Math.cos(d) - Math.sin(lat1 * rad) * Math.sin(lat2),
    );
  return [lon2 / rad, lat2 / rad];
}

/** Circle polygon around a point, for approximate place-name uncertainty. */
export function circlePolygon(center: [number, number], radiusKm: number, points = 48): [number, number][] {
  const ring: [number, number][] = [];
  for (let i = 0; i <= points; i++) ring.push(destination(center, (i / points) * 360, radiusKm));
  return ring;
}

export function nearestPoint<T extends { lat: number; lon: number }>(
  lon: number,
  lat: number,
  points: T[],
): T | null {
  let best: T | null = null;
  let bestD = Infinity;
  for (const p of points) {
    const d = haversineKm([lon, lat], [p.lon, p.lat]);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
