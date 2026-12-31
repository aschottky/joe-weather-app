import type { Range } from './types.js';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const toRad = (d: number) => (d * Math.PI) / 180;
export const toDeg = (r: number) => (r * 180) / Math.PI;
export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);

/** Normalise a bearing to [0, 360). */
export const norm360 = (d: number) => ((d % 360) + 360) % 360;

/** Smallest angle between two bearings, 0–180. */
export const angDiff = (a: number, b: number) => {
  const d = Math.abs(norm360(a) - norm360(b));
  return d > 180 ? 360 - d : d;
};

/** Degrees a bearing sits outside a clockwise window [from, to]; 0 when inside. */
export function outsideWindow(bearing: number, [from, to]: [number, number]): number {
  const span = norm360(to - from);
  const off = norm360(bearing - from);
  if (off <= span) return 0;
  return Math.min(off - span, 360 - off);
}

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
export const compass = (deg: number) => COMPASS[Math.round(norm360(deg) / 22.5) % 16];

export const OK_EDGE = 0.4;
export const FLOOR = 0.05;

/**
 * Factor score for a value against its ranges.
 * 1 inside `ideal`, falling linearly to 0.4 at the `ok` edges, then on to a 0.05 floor
 * over the same distance again. Hard limits are handled by the caller, not here.
 */
export function rangeScore(v: number, { ideal: [a, b], ok: [lo, hi] }: Range): number {
  if (v >= a && v <= b) return 1;
  const below = v < a;
  const edge = below ? a : b;
  const okEdge = below ? lo : hi;
  const width = Math.abs(edge - okEdge) || Math.max(1, (b - a) * 0.5);
  const dist = Math.abs(v - edge);
  if (dist <= width && Math.abs(edge - okEdge) > 0) return 1 - (1 - OK_EDGE) * (dist / width);
  const beyond = Math.abs(edge - okEdge) > 0 ? (dist - width) / width : dist / width;
  return Math.max(FLOOR, OK_EDGE - (OK_EDGE - FLOOR) * beyond);
}

/** Weighted geometric mean of 0–1 scores. A single near-zero factor sinks the result. */
export function weightedGeoMean(items: { s: number; weight: number }[]): number {
  let wsum = 0;
  let acc = 0;
  for (const { s, weight } of items) {
    if (weight <= 0) continue;
    wsum += weight;
    acc += weight * Math.log(Math.max(s, 1e-6));
  }
  return wsum ? Math.exp(acc / wsum) : NaN;
}

/** Great-circle distance in km. */
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}
