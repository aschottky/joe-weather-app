// How far a spot is from the ocean: the nearest NOAA tide station (they line every US coast).
// Setup uses it to tell surfers in Springfield, MO there's no surf, and to word lake questions.
//   GET /api/coast?lat=..&lon=..  →  { km, name, state }

import { nearestTideStation } from '../src/sources/coops.js';
import { json, numParam } from './_lib.js';

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const lat = numParam(q, 'lat');
  const lon = numParam(q, 'lon');
  if (lat === undefined || lon === undefined || Math.abs(lat) > 90 || Math.abs(lon) > 180) return json({ error: 'lat and lon please' }, 400);
  const s = await nearestTideStation(lat, lon, Infinity);
  if (!s) return json({ error: 'No stations' }, 500);
  return json({ km: Math.round(s.km), name: s.name, state: s.state }, 200, { 'Cache-Control': 'public, s-maxage=604800' });
}
