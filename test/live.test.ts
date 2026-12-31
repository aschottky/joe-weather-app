// Contract tests against the real APIs. Opt-in: `npm run test:live`.
// They catch upstream format changes (like SWPC's 2026 Kp JSON change or the USGS migration).

import { describe, expect, it } from 'vitest';
import { fetchTides, nearestTideStation } from '../src/sources/coops.js';
import { nearestBuoy } from '../src/sources/ndbc.js';
import { fetchAlerts } from '../src/sources/nws.js';
import { fetchAir, fetchMarine, fetchWeather } from '../src/sources/openmeteo.js';
import { fetchNwpsFlow, fetchUsgsFlow, nwpsGauge } from '../src/sources/rivers.js';
import { fetchKp, fetchSnowDepth, nearestSnotel } from '../src/sources/sky-snow.js';

const live = process.env.LIVE ? describe : describe.skip;
const T = 30000;

live('live sources', () => {
  it('Open-Meteo forecast: 16 days hourly in our units', async () => {
    const w = await fetchWeather(37.76, -122.51);
    expect(w.tz).toBe('America/Los_Angeles');
    expect(w.time.length).toBeGreaterThanOrEqual(24 * 16);
    const temps = w.series.temp!.filter((v): v is number => v !== null);
    expect(Math.min(...temps)).toBeGreaterThan(-40);
    expect(Math.max(...temps)).toBeLessThan(130);
    expect(w.series.visibility!.find((v) => v !== null)!).toBeLessThan(200); // miles, not feet
  }, T);

  it('Open-Meteo marine: swell trains in feet', async () => {
    const m = await fetchMarine(37.76, -122.51, 7);
    expect(m.series.swellHeight!.some((v) => v !== null && v > 0 && v < 60)).toBe(true);
    expect(m.series.swellPeriod!.some((v) => v !== null && v > 2)).toBe(true);
  }, T);

  it('Open-Meteo air quality: US AQI', async () => {
    const a = await fetchAir(37.76, -122.51);
    expect(a.series.aqi!.some((v) => v !== null && v >= 0)).toBe(true);
  }, T);

  it('CO-OPS: nearest station and alternating highs and lows', async () => {
    const st = await nearestTideStation(37.76, -122.51);
    expect(st).not.toBeNull();
    const ev = await fetchTides('9414290', Math.floor(Date.now() / 1000), 48);
    expect(ev.length).toBeGreaterThanOrEqual(6);
    for (let i = 1; i < ev.length; i++) expect(ev[i].type).not.toBe(ev[i - 1].type);
  }, T);

  it('NWS alerts: an array (possibly empty)', async () => {
    expect(Array.isArray(await fetchAlerts(37.2, -93.3))).toBe(true);
  }, T);

  it('SWPC Kp: numeric 3-hourly values', async () => {
    const kp = await fetchKp();
    expect(kp.length).toBeGreaterThan(20);
    expect(kp.every((p) => Number.isFinite(p.kp) && Number.isFinite(p.t))).toBe(true);
  }, T);

  it('USGS OGC + NWPS: James River at Galena', async () => {
    const g = await nwpsGauge('GLNM7');
    expect(g.usgsId).toBe('07052500');
    const obs = await fetchUsgsFlow('07052500');
    expect(obs.length).toBeGreaterThan(10);
    const nw = await fetchNwpsFlow('GLNM7');
    expect(nw.observed.length + nw.forecast.length).toBeGreaterThan(0);
  }, T);

  it('SNOTEL: nearest station to Breckenridge has a depth reading', async () => {
    const st = await nearestSnotel(39.4808, -106.0667);
    expect(st).not.toBeNull();
    const d = await fetchSnowDepth(st!.triplet);
    expect(d === null || d.depthIn >= 0).toBe(true);
  }, T);

  it('NDBC: a buoy near San Francisco', async () => {
    const b = await nearestBuoy(37.76, -122.51);
    expect(b?.waveHeightFt).toBeGreaterThan(0);
  }, T);
});
