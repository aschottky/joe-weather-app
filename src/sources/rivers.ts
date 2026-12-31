// River flow: USGS observations (new OGC API; legacy waterservices shuts down Q1 2027)
// plus NOAA NWPS forecasts, stitched onto the hourly timeline.

import { haversineKm } from '../engine/math.js';
import type { Series } from '../engine/types.js';
import { getJson, qs } from './http.js';

const USGS = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections';
const NWPS = 'https://api.water.noaa.gov/nwps/v1';

const usgsHeaders = () => (process.env.USGS_API_KEY ? { 'X-Api-Key': process.env.USGS_API_KEY } : undefined);

export interface FlowPoint { t: number; cfs: number }

export interface NwpsGauge { lid: string; name: string; lat: number; lon: number; usgsId?: string; km?: number }

const bbox = (lat: number, lon: number, km: number) => {
  const dLat = km / 111;
  const dLon = km / (111 * Math.cos((lat * Math.PI) / 180));
  return { xmin: lon - dLon, ymin: lat - dLat, xmax: lon + dLon, ymax: lat + dLat };
};

export async function nearestNwpsGauge(lat: number, lon: number, maxKm = 25): Promise<NwpsGauge | null> {
  const b = bbox(lat, lon, maxKm);
  const res = await getJson<{ gauges: { lid: string; name: string; latitude: number; longitude: number }[] }>(
    `${NWPS}/gauges?${qs({ 'bbox.xmin': b.xmin, 'bbox.ymin': b.ymin, 'bbox.xmax': b.xmax, 'bbox.ymax': b.ymax, srid: 'EPSG_4326' })}`,
  );
  let best: NwpsGauge | null = null;
  for (const g of res.gauges ?? []) {
    const km = haversineKm(lat, lon, g.latitude, g.longitude);
    if (km <= maxKm && (!best || km < best.km!)) best = { lid: g.lid, name: g.name, lat: g.latitude, lon: g.longitude, km };
  }
  if (best) best.usgsId = (await nwpsGauge(best.lid)).usgsId;
  return best;
}

export async function nwpsGauge(lid: string): Promise<NwpsGauge> {
  const g = await getJson<{ lid: string; name: string; latitude: number; longitude: number; usgsId?: string }>(`${NWPS}/gauges/${lid}`);
  return { lid: g.lid, name: g.name, lat: g.latitude, lon: g.longitude, usgsId: g.usgsId || undefined };
}

interface StageflowSeries { secondaryUnits?: string; data?: { validTime: string; secondary: number }[] }

function flowPoints(s?: StageflowSeries): FlowPoint[] {
  if (!s?.data) return [];
  const mult = s.secondaryUnits === 'kcfs' ? 1000 : 1;
  return s.data
    .filter((d) => d.secondary >= 0)
    .map((d) => ({ t: Date.parse(d.validTime) / 1000, cfs: d.secondary * mult }));
}

export async function fetchNwpsFlow(lid: string): Promise<{ observed: FlowPoint[]; forecast: FlowPoint[] }> {
  const res = await getJson<{ observed?: StageflowSeries; forecast?: StageflowSeries }>(`${NWPS}/gauges/${lid}/stageflow`);
  return { observed: flowPoints(res.observed), forecast: flowPoints(res.forecast) };
}

/** Last two days of 15-minute discharge from USGS. */
export async function fetchUsgsFlow(site: string): Promise<FlowPoint[]> {
  const id = site.startsWith('USGS-') ? site : `USGS-${site}`;
  const res = await getJson<{ features: { properties: { time: string; value: string } }[] }>(
    `${USGS}/continuous/items?${qs({ monitoring_location_id: id, parameter_code: '00060', time: 'P2D', limit: 1000, f: 'json' })}`,
    { headers: usgsHeaders() },
  );
  return res.features
    .map((f) => ({ t: Date.parse(f.properties.time) / 1000, cfs: Number(f.properties.value) }))
    .filter((p) => Number.isFinite(p.cfs) && p.cfs >= 0)
    .sort((a, b) => a.t - b.t);
}

/** How long past the last known point we hold the flow steady before giving up. */
const PERSIST_HOURS = 72;

/**
 * Hourly flow from observations then forecast points, linearly interpolated.
 * After the last point the value is held for up to 72 hours (rivers change slowly
 * in dry weather), then null.
 */
export function flowSeries(time: number[], points: FlowPoint[]): { series: Series; persistedFrom: number | null } {
  const pts = [...points].sort((a, b) => a.t - b.t);
  if (!pts.length) return { series: time.map(() => null), persistedFrom: null };
  const last = pts[pts.length - 1];
  const series = time.map((t) => {
    if (t < pts[0].t) return null;
    if (t >= last.t) return t - last.t <= PERSIST_HOURS * 3600 ? last.cfs : null;
    let k = 0;
    while (pts[k + 1].t <= t) k++;
    const a = pts[k], b = pts[k + 1];
    return a.cfs + ((b.cfs - a.cfs) * (t - a.t)) / (b.t - a.t);
  });
  return { series, persistedFrom: last.t };
}
