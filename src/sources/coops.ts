// NOAA CO-OPS tide predictions (free, no key).

import { haversineKm } from '../engine/math.js';
import type { TideEvent } from '../engine/types.js';
import { COOPS_STATIONS } from './data/coops-stations.js';
import { getJson, qs } from './http.js';

const API = 'https://api.tidesandcurrents.noaa.gov';

export interface TideStation { id: string; name: string; state: string; lat: number; lon: number; type: 'R' | 'S' | string }

/** Tide stations, from the snapshot in data/ (refresh with scripts/make-stations.ts). */
export async function tideStations(): Promise<TideStation[]> {
  return COOPS_STATIONS.map(([id, name, state, lat, lon, type]) => ({ id, name, state, lat, lon, type }));
}

export async function nearestTideStation(lat: number, lon: number, maxKm = 40): Promise<(TideStation & { km: number }) | null> {
  let best: (TideStation & { km: number }) | null = null;
  for (const s of await tideStations()) {
    const km = haversineKm(lat, lon, s.lat, s.lon);
    if (km <= maxKm && (!best || km < best.km)) best = { ...s, km };
  }
  return best;
}

const gmtStamp = (t: number) => new Date(t * 1000).toISOString().slice(0, 16).replace(/-/g, '').replace('T', ' ');

/** High/low predictions from `from` for `hours` hours, heights in ft above MLLW. */
export async function fetchTides(station: string, from: number, hours: number): Promise<TideEvent[]> {
  const url = `${API}/api/prod/datagetter?${qs({
    product: 'predictions',
    application: 'joeweather',
    begin_date: gmtStamp(from),
    range: Math.ceil(hours),
    datum: 'MLLW',
    station,
    time_zone: 'gmt',
    units: 'english',
    interval: 'hilo',
    format: 'json',
  })}`;
  const res = await getJson<{ predictions?: { t: string; v: string; type: 'H' | 'L' }[]; error?: { message: string } }>(url);
  if (!res.predictions) throw new Error(`CO-OPS ${station}: ${res.error?.message ?? 'no predictions'}`);
  return res.predictions.map((p) => ({ t: Date.parse(`${p.t.replace(' ', 'T')}:00Z`) / 1000, height: Number(p.v), type: p.type }));
}
