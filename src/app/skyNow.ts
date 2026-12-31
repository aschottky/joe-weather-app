// "What's it doing right now?" for the hero: at an activity's spot (from its bundle)
// or where the visitor is (from /api/here, for the welcome screen).

import { useEffect, useState } from 'react';
import { localParts, prepare, type DayResult, type ForecastBundle, type Spot } from '../engine/index.js';
import { skyFor, type Sky } from '../sky.js';

export interface SkyNow { sky: Sky; tempF: number | null; place?: string }

const nearest = (xs: number[], t: number) => xs.reduce((b, x) => (Math.abs(x - t) < Math.abs(b - t) ? x : b), xs[0]);

/** Current conditions at a spot, from the hour of its bundle that contains `now`. */
export function skyAtSpot(bundle: ForecastBundle | undefined, spot: Spot, now = Date.now() / 1000): SkyNow | null {
  if (!bundle) return null;
  const i = bundle.time.findIndex((t) => t <= now && now < t + 3600);
  const code = i >= 0 ? bundle.series.weatherCode?.[i] : null;
  if (code === null || code === undefined) return null;
  const { astro } = prepare(bundle, spot);
  const sky = skyFor({
    weatherCode: code,
    isDay: astro.sunAlt[i] > -0.833,
    gustMph: bundle.series.gust?.[i],
    now,
    sunrise: astro.sunrises.length ? nearest(astro.sunrises, now) : null,
    sunset: astro.sunsets.length ? nearest(astro.sunsets, now) : null,
  });
  const temp = bundle.series.temp?.[i];
  return { sky, tempF: temp === null || temp === undefined ? null : Math.round(temp), place: spot.name };
}

/**
 * The sky for a day on the activity screen: right now if it's today, else the forecast at
 * the day's best window (or `fallbackHour` local time when the day has no window).
 */
export function skyOnDay(
  bundle: ForecastBundle | undefined,
  spot: Spot,
  day: DayResult | undefined,
  now = Date.now() / 1000,
  fallbackHour = 12,
): { sky: SkyNow | null; at: number | null; today: boolean } {
  if (!bundle || !day) return { sky: null, at: null, today: false };
  if (localParts(now, bundle.tz).date === day.date) return { sky: skyAtSpot(bundle, spot, now), at: now, today: true };
  const at =
    day.window?.peakStart ??
    bundle.time.find((t) => {
      const p = localParts(t, bundle.tz);
      return p.date === day.date && p.hour === fallbackHour;
    }) ??
    null;
  return { sky: at === null ? null : skyAtSpot(bundle, spot, at), at, today: false };
}

const HERE_KEY = 'joe.here';

/** The visitor's approximate location and sky (IP-based, no prompt). Cached for the session. */
export function useHere(): SkyNow | null {
  const [here, setHere] = useState<SkyNow | null>(() => {
    try {
      const raw = sessionStorage.getItem(HERE_KEY);
      const hit = raw ? (JSON.parse(raw) as SkyNow & { at: number }) : null;
      return hit && Date.now() - hit.at < 15 * 60 * 1000 ? hit : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (here) return;
    fetch('/api/here')
      .then((r) => r.json())
      .then((b) => {
        if (!b.located || !b.sky) return;
        const value: SkyNow = { sky: b.sky, tempF: b.tempF ?? null, place: [b.city, b.region].filter(Boolean).join(', ') || undefined };
        setHere(value);
        try {
          sessionStorage.setItem(HERE_KEY, JSON.stringify({ ...value, at: Date.now() }));
        } catch { /* ignore */ }
      })
      .catch(() => {});
  }, [here]);
  return here;
}
