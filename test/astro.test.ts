import { SearchMoonPhase, SearchRiseSet, Body, Observer } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { computeAstro, geomagneticLatitude, inLegalLight, kpNeeded, solunarValue } from '../src/engine/astro.js';

const SF = { lat: 37.7594, lon: -122.5107 };

describe('computeAstro', () => {
  it('puts the equinox noon sun at 90° minus latitude', () => {
    // Solar noon in SF is about 20:09 UTC; the hour starting 19:39 has its midpoint there.
    const t = Date.UTC(2026, 8, 22, 19, 39) / 1000;
    const a = computeAstro([t], SF.lat, SF.lon);
    expect(a.sunAlt[0]).toBeGreaterThan(90 - SF.lat - 1.5);
    expect(a.sunAlt[0]).toBeLessThan(90 - SF.lat + 1.5);
  });

  it('sees a full moon as fully lit and a new moon as dark', () => {
    const full = SearchMoonPhase(180, new Date('2026-06-01'), 40)!.date.getTime() / 1000;
    const fresh = SearchMoonPhase(0, new Date('2026-06-01'), 40)!.date.getTime() / 1000;
    const a = computeAstro([full - 1800, fresh - 1800], SF.lat, SF.lon);
    expect(a.moonIllum[0]).toBeGreaterThan(0.98);
    expect(a.moonIllum[1]).toBeLessThan(0.02);
    expect(Math.abs(Math.cos((a.moonPhase[0] * Math.PI) / 180))).toBeGreaterThan(0.99);
  });

  it('finds about two moon transits per day', () => {
    const start = Date.UTC(2026, 8, 24) / 1000;
    const time = Array.from({ length: 72 }, (_, i) => start + i * 3600);
    const a = computeAstro(time, SF.lat, SF.lon);
    const inside = a.moonTransits.filter((t) => t >= start && t < start + 3 * 86400);
    expect(inside.length).toBeGreaterThanOrEqual(5);
    expect(inside.length).toBeLessThanOrEqual(6);
    // Every transit hour is a major solunar period.
    for (const tr of inside) {
      const i = Math.floor((tr - start) / 3600);
      if (i >= 0 && i < time.length) expect(a.solunar[i]).toBe(1);
    }
  });
});

describe('solunarValue', () => {
  it('ranks major > minor > near major > between', () => {
    expect(solunarValue(1000, [1000 + 3000], [])).toBe(1);
    expect(solunarValue(1000, [1000 + 20000], [1000 + 1000])).toBe(0.75);
    expect(solunarValue(1000, [1000 + 5000], [])).toBe(0.5);
    expect(solunarValue(1000, [1000 + 20000], [1000 + 20000])).toBe(0.25);
  });
});

describe('legal light', () => {
  const obs = new Observer(37.2, -93.3, 0);
  const rise = SearchRiseSet(Body.Sun, obs, 1, new Date('2026-11-07T00:00:00Z'), 2)!.date.getTime() / 1000;
  const set = SearchRiseSet(Body.Sun, obs, -1, new Date(rise * 1000), 1)!.date.getTime() / 1000;

  it('includes 30 minutes either side of the sun', () => {
    expect(inLegalLight(rise - 20 * 60, [rise], [set], 30)).toBe(true);
    expect(inLegalLight(set + 25 * 60, [rise], [set], 30)).toBe(true);
  });
  it('excludes the rest of the night', () => {
    expect(inLegalLight(rise - 40 * 60, [rise], [set], 30)).toBe(false);
    expect(inLegalLight(set + 3 * 3600, [rise], [set], 30)).toBe(false);
  });
});

describe('aurora thresholds', () => {
  it('places Duluth near 56° geomagnetic, needing about Kp 5', () => {
    const g = geomagneticLatitude(46.79, -92.1);
    expect(g).toBeGreaterThan(54);
    expect(g).toBeLessThan(58);
    expect(kpNeeded(g)).toBeGreaterThan(4);
    expect(kpNeeded(g)).toBeLessThan(6.5);
  });
  it('needs a big storm for Missouri', () => {
    expect(kpNeeded(geomagneticLatitude(37.2, -93.3))).toBeGreaterThanOrEqual(8);
  });
});
