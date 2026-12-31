import { describe, expect, it } from 'vitest';
import { angDiff, compass, outsideWindow, rangeScore, weightedGeoMean } from '../src/engine/math.js';
import { tideAt } from '../src/engine/tide.js';
import { parseAvailability } from '../src/engine/availability.js';

describe('rangeScore', () => {
  const r = { ideal: [10, 20] as [number, number], ok: [5, 30] as [number, number] };

  it('is 1 inside the ideal range', () => {
    expect(rangeScore(10, r)).toBe(1);
    expect(rangeScore(15, r)).toBe(1);
    expect(rangeScore(20, r)).toBe(1);
  });

  it('is 0.4 at the ok edges (marginal)', () => {
    expect(rangeScore(5, r)).toBeCloseTo(0.4);
    expect(rangeScore(30, r)).toBeCloseTo(0.4);
  });

  it('falls to the 0.05 floor one more width past ok', () => {
    expect(rangeScore(0, r)).toBeCloseTo(0.05);
    expect(rangeScore(-100, r)).toBe(0.05);
    expect(rangeScore(40, r)).toBeCloseTo(0.05);
  });

  it('decreases monotonically away from ideal', () => {
    let last = 1;
    for (let v = 20; v <= 45; v += 0.5) {
      const s = rangeScore(v, r);
      expect(s).toBeLessThanOrEqual(last);
      last = s;
    }
  });
});

describe('weightedGeoMean', () => {
  it('is 1 when everything is perfect', () => {
    expect(weightedGeoMean([{ s: 1, weight: 3 }, { s: 1, weight: 1 }])).toBeCloseTo(1);
  });
  it('lets one terrible heavy factor sink the result', () => {
    expect(weightedGeoMean([{ s: 0.05, weight: 4 }, { s: 1, weight: 4 }])).toBeLessThan(0.25);
  });
  it('barely notices a small, lightly weighted miss', () => {
    expect(weightedGeoMean([{ s: 0.8, weight: 0.5 }, { s: 1, weight: 9.5 }])).toBeGreaterThan(0.98);
  });
});

describe('angles', () => {
  it('angDiff is the shortest way round', () => {
    expect(angDiff(350, 10)).toBe(20);
    expect(angDiff(90, 270)).toBe(180);
    expect(angDiff(-90, 270)).toBe(0);
  });
  it('outsideWindow handles windows that wrap north', () => {
    expect(outsideWindow(0, [300, 30])).toBe(0);
    expect(outsideWindow(45, [300, 30])).toBe(15);
    expect(outsideWindow(280, [300, 30])).toBe(20);
    expect(outsideWindow(250, [200, 320])).toBe(0);
    expect(outsideWindow(90, [200, 320])).toBe(110);
  });
  it('compass names bearings', () => {
    expect(compass(0)).toBe('N');
    expect(compass(292)).toBe('WNW');
    expect(compass(359)).toBe('N');
  });
});

describe('tideAt', () => {
  const events = [
    { t: 0, height: 0, type: 'L' as const },
    { t: 6 * 3600, height: 6, type: 'H' as const },
    { t: 12 * 3600, height: 1, type: 'L' as const },
  ];
  it('matches the predictions at each high and low', () => {
    expect(tideAt(0, events)!.height).toBeCloseTo(0);
    expect(tideAt(6 * 3600, events)!.height).toBeCloseTo(6);
    expect(tideAt(12 * 3600, events)!.height).toBeCloseTo(1);
  });
  it('is halfway at mid-tide, rising fastest there', () => {
    const mid = tideAt(3 * 3600, events)!;
    expect(mid.height).toBeCloseTo(3);
    expect(mid.rate).toBeCloseTo((6 * Math.PI) / 12, 5);
    expect(mid.level).toBeCloseTo(0.5);
  });
  it('is falling after high tide and slack at the turn', () => {
    expect(tideAt(9 * 3600, events)!.rate).toBeLessThan(0);
    expect(Math.abs(tideAt(6 * 3600, events)!.rate)).toBeLessThan(1e-9);
  });
  it('is null outside the predictions', () => {
    expect(tideAt(13 * 3600, events)).toBeNull();
  });
});

describe('parseAvailability', () => {
  it('reads groups, ranges and hours', () => {
    expect(parseAvailability('weekends')).toEqual([{ days: [0, 6], from: 0, to: 24 }]);
    expect(parseAvailability('mon-fri 17-21; sat,sun')).toEqual([
      { days: [1, 2, 3, 4, 5], from: 17, to: 21 },
      { days: [0, 6], from: 0, to: 24 },
    ]);
    expect(parseAvailability('fri-mon')[0].days).toEqual([0, 1, 5, 6]);
  });
  it('rejects nonsense', () => {
    expect(() => parseAvailability('someday')).toThrow();
  });
});
