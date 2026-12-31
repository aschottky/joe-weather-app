// NOAA SWPC Kp forecast (aurora) and NRCS SNOTEL snow depth. Both free, no key.

import { haversineKm } from '../engine/math.js';
import type { Series } from '../engine/types.js';
import { SNOTEL_STATIONS } from './data/snotel-stations.js';
import { getJson, qs } from './http.js';

export interface KpPoint { t: number; kp: number; observed: boolean }

/** 3-hourly Kp, about a week back and 3 days ahead. Format changed 2026-03-31 to an array of objects. */
export async function fetchKp(): Promise<KpPoint[]> {
  const rows = await getJson<{ time_tag: string; kp: number; observed: string }[]>(
    'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json',
  );
  return rows.map((r) => ({ t: Date.parse(`${r.time_tag}Z`) / 1000, kp: Number(r.kp), observed: r.observed === 'observed' }));
}

export function kpSeries(time: number[], points: KpPoint[]): Series {
  return time.map((t) => {
    const block = points.find((p) => t >= p.t && t < p.t + 3 * 3600);
    return block ? block.kp : null;
  });
}

const AWDB = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1';

export interface SnotelStation { triplet: string; name: string; lat: number; lon: number; elevation: number }

/** SNOTEL stations, from the snapshot in data/ (refresh with scripts/make-stations.ts). */
export async function snotelStations(): Promise<SnotelStation[]> {
  return SNOTEL_STATIONS.map(([triplet, name, lat, lon, elevation]) => ({ triplet, name, lat, lon, elevation }));
}

export async function nearestSnotel(lat: number, lon: number, maxKm = 30): Promise<(SnotelStation & { km: number }) | null> {
  let best: (SnotelStation & { km: number }) | null = null;
  for (const s of await snotelStations()) {
    const km = haversineKm(lat, lon, s.lat, s.lon);
    if (km <= maxKm && (!best || km < best.km)) best = { ...s, km };
  }
  return best;
}

/** Most recent daily snow depth (inches) in the last week. */
export async function fetchSnowDepth(triplet: string, now = Date.now() / 1000): Promise<{ depthIn: number; date: string } | null> {
  const day = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);
  const res = await getJson<{ data: { values: { date: string; value: number | null }[] }[] }[]>(
    `${AWDB}/data?${qs({ stationTriplets: triplet, elements: 'SNWD', duration: 'DAILY', beginDate: day(now - 7 * 86400), endDate: day(now) })}`,
  );
  const values = res[0]?.data?.[0]?.values?.filter((v) => v.value !== null) ?? [];
  const last = values[values.length - 1];
  return last ? { depthIn: last.value!, date: last.date } : null;
}
