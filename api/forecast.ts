// GET /api/forecast?lat&lon[&elev&water&src=marine,tides,...&tide&nwps&usgs&snotel]
// Builds a ForecastBundle for one spot. Scoring happens in the browser, so the
// response is the same for everyone at that spot and caches well at the edge.

import type { SourceGroup } from '../src/engine/sources-map.js';
import type { Spot } from '../src/engine/types.js';
import { buildBundle } from '../src/sources/bundle.js';
import { json, numParam, stationParam } from './_lib.js';

const GROUPS: SourceGroup[] = ['marine', 'tides', 'river', 'kp', 'air', 'snotel'];
const WATER = ['ocean', 'river', 'lake'] as const;

export async function GET(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const lat = numParam(q, 'lat');
  const lon = numParam(q, 'lon');
  if (lat === undefined || lon === undefined || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: 'lat and lon are required' }, 400);
  }
  const water = q.get('water');
  const spot: Spot = {
    name: 'spot',
    lat,
    lon,
    elevation: numParam(q, 'elev'),
    water: WATER.find((w) => w === water),
    tideStation: stationParam(q, 'tide'),
    nwpsGauge: stationParam(q, 'nwps'),
    usgsSite: stationParam(q, 'usgs'),
    snotel: stationParam(q, 'snotel'),
  };
  const src = (q.get('src') ?? '').split(',').filter((s): s is SourceGroup => GROUPS.includes(s as SourceGroup));

  try {
    const { bundle, spot: resolved } = await buildBundle(spot, src);
    const stations = {
      tideStation: resolved.tideStation,
      nwpsGauge: resolved.nwpsGauge,
      usgsSite: resolved.usgsSite,
      snotel: resolved.snotel,
    };
    return json({ bundle, stations }, 200, { 'Cache-Control': 'public, s-maxage=1800, stale-while-revalidate=3600' });
  } catch (err) {
    return json({ error: 'The forecast is unavailable right now', detail: (err as Error).message }, 502);
  }
}
