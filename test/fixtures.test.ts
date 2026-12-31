// Regression checks on real bundles captured from the live APIs (npm run best-days -- --save).
// These don't assert "good" or "bad" days (the weather was whatever it was) but they
// catch crashes, NaNs, and broken structure when the engine or adapters change.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PROFILE_BY_ID, scoreActivity } from '../src/engine/index.js';
import type { ForecastBundle, Spot } from '../src/engine/types.js';

const dir = join(import.meta.dirname, 'fixtures');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

describe.each(files)('%s', (file) => {
  const { spot, bundle, activities } = JSON.parse(readFileSync(join(dir, file), 'utf8')) as {
    spot: Spot; bundle: ForecastBundle; activities: string[];
  };

  it('has a sane bundle', () => {
    expect(bundle.time.length).toBeGreaterThanOrEqual(24 * 8);
    expect(bundle.series.temp?.filter((v) => v !== null).length).toBeGreaterThan(24 * 7);
    for (let i = 1; i < bundle.time.length; i++) expect(bundle.time[i] - bundle.time[i - 1]).toBe(3600);
  });

  it.each(activities)('scores %s without NaNs', (id) => {
    const result = scoreActivity(bundle, spot, PROFILE_BY_ID[id]);
    expect(result.days.length).toBeGreaterThanOrEqual(7);
    for (const h of result.hours) {
      if (h.score !== null) expect(Number.isInteger(h.score) && h.score >= 0 && h.score <= 100).toBe(true);
    }
    for (const d of result.days) {
      if (d.score === null) {
        expect(d.note).toBeTruthy();
        continue;
      }
      expect(d.score).toBeGreaterThanOrEqual(0);
      expect(d.score).toBeLessThanOrEqual(100);
      expect(d.window!.end).toBeGreaterThan(d.window!.start);
      expect(d.confidence).toMatch(/high|medium|low/);
      for (const r of d.reasons) expect(r.text).not.toMatch(/NaN|undefined/);
    }
    // Weather-driven activities should always have something scored in the first week.
    if (!['ski', 'aurora', 'surf'].includes(id)) expect(result.days.slice(0, 7).some((d) => d.score !== null)).toBe(true);
  });
});
