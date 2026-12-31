// Builds synthetic ForecastBundles for golden-day tests: a flat baseline with
// per-hour overrides, on a real timeline so astronomy and local time are genuine.

import type { ForecastBundle, SeriesKey, TideEvent, WeatherAlert } from '../src/engine/types.js';
import { localParts } from '../src/engine/time.js';

export interface SynthOpts {
  /** Unix seconds of local midnight on day 0. */
  start: number;
  days?: number;
  tz?: string;
  lat?: number;
  lon?: number;
  elevation?: number;
  base: Partial<Record<SeriesKey, number | null>>;
  /** Per-hour overrides; `hour` and `day` are local. */
  at?: (p: { hour: number; day: number; t: number }) => Partial<Record<SeriesKey, number | null>> | undefined;
  tides?: TideEvent[];
  alerts?: WeatherAlert[];
  snowBase?: ForecastBundle['snowBase'];
  /** Defaults to `start` so every hour counts. */
  now?: number;
}

/** Ocean Beach, SF: handy default with a west-facing beach. */
export const SF = { lat: 37.7594, lon: -122.5107, tz: 'America/Los_Angeles' };

/** Local midnight for a date in a zone (fine for whole-hour offsets). */
export function localMidnight(date: string, tz: string): number {
  const guess = Date.parse(`${date}T00:00:00Z`) / 1000;
  const { hour } = localParts(guess, tz);
  const offsetHours = hour >= 12 ? hour - 24 : hour;
  return guess - offsetHours * 3600;
}

export function synthBundle(o: SynthOpts): ForecastBundle {
  const tz = o.tz ?? SF.tz;
  const n = (o.days ?? 3) * 24;
  const time = Array.from({ length: n }, (_, i) => o.start + i * 3600);
  const keys = new Set<SeriesKey>(Object.keys(o.base) as SeriesKey[]);
  const rows = time.map((t, i) => {
    const hour = localParts(t, tz).hour;
    const extra = o.at?.({ hour, day: Math.floor(i / 24), t }) ?? {};
    for (const k of Object.keys(extra)) keys.add(k as SeriesKey);
    return { ...o.base, ...extra };
  });
  const series: ForecastBundle['series'] = {};
  for (const k of keys) series[k] = rows.map((r) => r[k] ?? null);
  return {
    lat: o.lat ?? SF.lat,
    lon: o.lon ?? SF.lon,
    elevation: o.elevation ?? 0,
    tz,
    generatedAt: o.now ?? o.start,
    time,
    series,
    sources: {},
    tides: o.tides,
    alerts: o.alerts,
    snowBase: o.snowBase,
  };
}

/** Calm, mild, dry baseline weather. */
export const MILD: Partial<Record<SeriesKey, number>> = {
  temp: 62, feels: 62, humidity: 55, dewpoint: 45, precip: 0, precipProb: 0, weatherCode: 1,
  cloud: 5, visibility: 20, cape: 0, pressure: 1016, windSpeed: 4, windDir: 90, gust: 7, uv: 4, aqi: 25, jetWind: 40,
};
