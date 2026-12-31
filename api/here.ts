// GET /api/here — the visitor's approximate location (from Vercel's IP geolocation
// headers, no permission prompt) and what the sky looks like there right now.
// ?lat=&lon= overrides the location (local dev has no Vercel headers).
// Nothing is stored; coordinates are rounded to ~1 km before use.

import { skyFor } from '../src/sky.js';
import { getJson, qs } from '../src/sources/http.js';
import { json, numParam } from './_lib.js';

interface Current {
  time: number; weather_code: number; is_day: number; temperature_2m: number; wind_gusts_10m: number;
}

export async function GET(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const h = request.headers;
  const header = (k: string) => {
    const v = h.get(k);
    return v ? decodeURIComponent(v) : undefined;
  };
  const lat = numParam(q, 'lat') ?? Number(header('x-vercel-ip-latitude') ?? NaN);
  const lon = numParam(q, 'lon') ?? Number(header('x-vercel-ip-longitude') ?? NaN);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return json({ located: false }, 200, { 'Cache-Control': 'no-store' });

  const place = {
    city: q.has('lat') ? undefined : header('x-vercel-ip-city'),
    region: q.has('lat') ? undefined : header('x-vercel-ip-country-region'),
    country: q.has('lat') ? undefined : header('x-vercel-ip-country'),
  };

  try {
    const res = await getJson<{ timezone: string; current: Current; daily: { sunrise: number[]; sunset: number[] } }>(
      `https://api.open-meteo.com/v1/forecast?${qs({
        latitude: lat.toFixed(2),
        longitude: lon.toFixed(2),
        current: 'weather_code,is_day,temperature_2m,wind_gusts_10m',
        daily: 'sunrise,sunset',
        temperature_unit: 'fahrenheit',
        wind_speed_unit: 'mph',
        timezone: 'auto',
        timeformat: 'unixtime',
        forecast_days: 1,
        apikey: process.env.OPEN_METEO_API_KEY,
      })}`,
      { timeoutMs: 8000, retries: 1 },
    );
    const c = res.current;
    const sky = skyFor({
      weatherCode: c.weather_code,
      isDay: c.is_day === 1,
      gustMph: c.wind_gusts_10m,
      now: c.time,
      sunrise: res.daily.sunrise[0],
      sunset: res.daily.sunset[0],
    });
    return json(
      { located: true, ...place, lat: Number(lat.toFixed(2)), lon: Number(lon.toFixed(2)), tz: res.timezone, sky, weatherCode: c.weather_code, isDay: c.is_day === 1, tempF: Math.round(c.temperature_2m) },
      200,
      // Per-visitor (IP-based), so never cache at the edge.
      { 'Cache-Control': 'private, max-age=600' },
    );
  } catch (err) {
    return json({ located: true, ...place, error: (err as Error).message }, 200, { 'Cache-Control': 'no-store' });
  }
}
