import { describe, expect, it } from 'vitest';
import { waterNear } from '../api/water.js';

describe('waterNear (bundled USGS lake snapshot)', () => {
  it('Springfield, MO is on no lake; the nearest big one is Table Rock (or another Ozark reservoir)', () => {
    const w = waterNear(37.209, -93.2923);
    expect(w.lake).toBeNull();
    expect(w.bigLake?.name).toBeTruthy();
    expect(w.bigLake!.km).toBeGreaterThan(30);
    expect(w.bigLake!.km).toBeLessThan(90);
  });

  it('a spot on Table Rock Lake is on Table Rock Lake', () => {
    const w = waterNear(36.596, -93.31);
    expect(w.lake?.name).toBe('Table Rock Lake');
    expect(w.lake!.km).toBeLessThanOrEqual(3);
  });

  it('downtown Chicago is on Lake Michigan', () => {
    expect(waterNear(41.88, -87.62).lake?.name).toBe('Lake Michigan');
  });

  it('the middle of the Great Plains has no lake', () => {
    expect(waterNear(39.5, -101.0).lake).toBeNull();
  });
});
