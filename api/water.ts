// Is there open water at a spot? From a bundled snapshot of US lakes and reservoirs of 2 km²+
// (USGS National Hydrography Dataset; scripts/make-lakes.ts), because the live USGS service
// takes 0.4–25 s to answer. Setup uses it so kiting in Springfield, MO gets a heads-up instead of
// "which way does the shore face?", and to name the lake when there is one.
//   GET /api/water?lat=..&lon=..  →  { lake, bigLake }
//     lake:    the lake the spot is on (shore within 3 km), or null
//     bigLake: the nearest named lake of 20 km²+ within 120 km, or null

import { LAKE_NAMES, LAKES } from '../src/sources/data/lakes.js';
import { json, numParam } from './_lib.js';

export interface Lake { name: string | null; areaKm2: number; km: number }

interface Outline { name: string | null; area: number; xs: Float64Array; ys: Float64Array; minX: number; maxX: number; minY: number; maxY: number }

let outlines: Outline[] | null = null;
/** Decode the snapshot once per function instance. */
function decode(): Outline[] {
  return (outlines ??= LAKES.map(([n, area, ...pts]) => {
    const k = pts.length / 2;
    const xs = new Float64Array(k);
    const ys = new Float64Array(k);
    let x = 0;
    let y = 0;
    for (let i = 0; i < k; i++) {
      x += pts[2 * i];
      y += pts[2 * i + 1];
      xs[i] = x / 100;
      ys[i] = y / 100;
    }
    return { name: n >= 0 ? LAKE_NAMES[n] : null, area, xs, ys, minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }));
}

/** Shore distance in km (0 inside the lake), on a local flat projection around the spot. */
function shoreKm(lat: number, lon: number, o: Outline, kx: number, ky: number): number {
  let inside = false;
  let best = Infinity;
  const k = o.xs.length;
  for (let i = 0, j = k - 1; i < k; j = i++) {
    const ax = (o.xs[j] - lon) * kx, ay = (o.ys[j] - lat) * ky;
    const bx = (o.xs[i] - lon) * kx, by = (o.ys[i] - lat) * ky;
    if (ay > 0 !== by > 0 && 0 < ((bx - ax) * (0 - ay)) / (by - ay) + ax) inside = !inside;
    const dx = bx - ax, dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy))) : 0;
    best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
  }
  return inside ? 0 : best;
}

export function waterNear(lat: number, lon: number): { lake: Lake | null; bigLake: Lake | null } {
  const kx = 111.32 * Math.cos((lat * Math.PI) / 180);
  const ky = 110.57;
  let lake: Lake | null = null;
  let bigLake: Lake | null = null;
  for (const o of decode()) {
    // Cheap lower bound from the outline's box before measuring properly.
    const bx = lon < o.minX ? o.minX - lon : lon > o.maxX ? lon - o.maxX : 0;
    const by = lat < o.minY ? o.minY - lat : lat > o.maxY ? lat - o.maxY : 0;
    const bound = Math.hypot(bx * kx, by * ky);
    const wantNear = bound <= 3;
    const wantBig = !!o.name && o.area >= 20 && bound <= Math.min(120, bigLake?.km ?? 120);
    if (!wantNear && !wantBig) continue;
    const km = shoreKm(lat, lon, o, kx, ky);
    const found = { name: o.name, areaKm2: o.area, km: Math.round(km * 10) / 10 };
    if (km <= 3 && (!lake || km < lake.km || (km === lake.km && o.area > lake.areaKm2))) lake = found;
    if (wantBig && km <= 120 && (!bigLake || km < bigLake.km)) bigLake = found;
  }
  return { lake, bigLake };
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const lat = numParam(q, 'lat');
  const lon = numParam(q, 'lon');
  if (lat === undefined || lon === undefined || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json({ error: 'lat and lon please' }, 400);
  return json(waterNear(lat, lon), 200, { 'Cache-Control': 'public, s-maxage=86400' });
}
