// NDBC buoy observations: one file with the latest reading from every station.
// Used for "right now" checks against the wave model, not for scoring.

import { haversineKm } from '../engine/math.js';
import type { BuoyObs } from '../engine/types.js';
import { getText } from './http.js';

interface Row extends BuoyObs { lat: number; lon: number }

const num = (s: string) => (s === 'MM' || s === undefined ? null : Number(s));

export async function latestBuoyObs(): Promise<Row[]> {
  const text = await getText('https://www.ndbc.noaa.gov/data/latest_obs/latest_obs.txt');
  const rows: Row[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;
    const c = line.trim().split(/\s+/);
    // STN LAT LON YYYY MM DD hh mm WDIR WSPD GST WVHT DPD APD MWD PRES PTDY ATMP WTMP DEWP VIS TIDE
    const t = Date.UTC(+c[3], +c[4] - 1, +c[5], +c[6], +c[7]) / 1000;
    const wvht = num(c[11]);
    const wtmp = num(c[18]);
    const wspd = num(c[9]);
    rows.push({
      station: c[0],
      lat: Number(c[1]),
      lon: Number(c[2]),
      t,
      waveHeightFt: wvht === null ? null : wvht / 0.3048,
      periodS: num(c[12]),
      dir: num(c[14]),
      windMph: wspd === null ? null : wspd * 2.23694,
      waterTempF: wtmp === null ? null : wtmp * 1.8 + 32,
    });
  }
  return rows;
}

/** Closest buoy reporting waves within maxKm. */
export async function nearestBuoy(lat: number, lon: number, maxKm = 80): Promise<BuoyObs | null> {
  let best: (Row & { km: number }) | null = null;
  for (const r of await latestBuoyObs()) {
    if (r.waveHeightFt === null) continue;
    const km = haversineKm(lat, lon, r.lat, r.lon);
    if (km <= maxKm && (!best || km < best.km)) best = { ...r, km };
  }
  if (!best) return null;
  const { lat: _lat, lon: _lon, km: _km, ...obs } = best;
  return obs;
}
