// GET /api/geocode?q=Pacifica — US place search via Open-Meteo's geocoder.

import { getJson, qs } from '../src/sources/http.js';
import { json } from './_lib.js';

interface Result {
  name: string; latitude: number; longitude: number; elevation?: number;
  admin1?: string; country_code?: string; feature_code?: string;
}

export async function GET(request: Request): Promise<Response> {
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 80);
  if (q.length < 2) return json({ results: [] });
  try {
    const res = await getJson<{ results?: Result[] }>(
      `https://geocoding-api.open-meteo.com/v1/search?${qs({ name: q, count: 8, language: 'en', format: 'json', countryCode: 'US' })}`,
    );
    const results = (res.results ?? []).map((r) => ({
      name: [r.name, r.admin1].filter(Boolean).join(', '),
      lat: r.latitude,
      lon: r.longitude,
      elevation: r.elevation === undefined ? undefined : Math.round(r.elevation / 0.3048),
    }));
    return json({ results }, 200, { 'Cache-Control': 'public, s-maxage=86400' });
  } catch (err) {
    return json({ error: 'Search is unavailable right now', detail: (err as Error).message }, 502);
  }
}
