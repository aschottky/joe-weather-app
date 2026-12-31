// Golden-day scenarios: synthetic but physically sensible conditions where the
// right answer is obvious to anyone who does the activity.

import { SearchMoonPhase } from 'astronomy-engine';
import { describe, expect, it } from 'vitest';
import { parseAvailability, PROFILE_BY_ID, resolveFactors, scoreActivity, scoreHours } from '../src/engine/index.js';
import { localParts } from '../src/engine/time.js';
import type { DayResult, Spot } from '../src/engine/types.js';
import { localMidnight, MILD, SF, synthBundle } from './synth.js';

const OB: Spot = { name: 'Ocean Beach', lat: SF.lat, lon: SF.lon, facing: 265, swellWindow: [200, 320] };
const SEP24 = localMidnight('2026-09-24', SF.tz); // a Thursday
const day = (days: DayResult[], n: number) => days[n];

const surfDay = (extra: object = {}) => ({
  ...MILD, swellHeight: 3, swellPeriod: 13, swellDir: 285, windSpeed: 4, windDir: 85, ...extra,
});

describe('surf', () => {
  const score = (base: object, opts = {}) =>
    scoreActivity(synthBundle({ start: SEP24, base }), OB, PROFILE_BY_ID.surf, opts).days;

  it('scores 3 ft @ 13s in the window with light offshore wind as Golden', () => {
    const d = day(score(surfDay()), 0);
    expect(d.score).toBeGreaterThanOrEqual(85);
    expect(d.label).toBe('Golden');
    expect(d.reasons.map((r) => r.text).join(' ')).toMatch(/Offshore|Glassy/);
  });

  it('calls the same swell with 18 mph onshore blown out', () => {
    const d = day(score(surfDay({ windSpeed: 18, windDir: 265 })), 0);
    expect(d.score).toBeLessThan(50);
    expect(d.reasons.some((r) => r.tone === 'bad' && /Onshore/.test(r.text))).toBe(true);
  });

  it('scores flat days 0', () => {
    expect(day(score(surfDay({ swellHeight: 0.5, swellPeriod: 6 })), 0).score).toBe(0);
  });

  it('ignores swell coming from behind the beach', () => {
    expect(day(score(surfDay({ swellHeight: 6, swellDir: 90 })), 0).score).toBe(0);
  });

  it('knows 8 ft is too big for a beginner but great for an advanced surfer', () => {
    const big = surfDay({ swellHeight: 5, swellPeriod: 14 });
    expect(day(score(big, { skill: 'beginner' }), 0).score).toBe(0);
    expect(day(score(big, { skill: 'advanced' }), 0).score).toBeGreaterThanOrEqual(85);
  });

  it('prefers a long-period groundswell to short-period windswell', () => {
    const ground = day(score(surfDay({ swellHeight: 3, swellPeriod: 14 })), 0).score!;
    const wind = day(score(surfDay({ swellHeight: 5, swellPeriod: 6 })), 0).score!;
    expect(ground).toBeGreaterThan(wind + 15);
  });
});

describe('kite', () => {
  const crissy: Spot = { name: 'Crissy Field', lat: 37.806, lon: -122.466, facing: 0 };
  const score = (windMph: number, windDir: number) =>
    day(scoreActivity(synthBundle({ start: SEP24, base: { ...MILD, windSpeed: windMph, windDir, gust: windMph + 3 } }), crissy, PROFILE_BY_ID.kite).days, 0);

  it('loves 18 kt side-shore', () => expect(score(20.7, 270).score).toBeGreaterThanOrEqual(85));
  it('never recommends offshore wind, however good the speed', () => {
    const d = score(20.7, 180);
    expect(d.score).toBe(0);
    expect(d.reasons[0].text).toMatch(/Offshore/);
  });
  it('scores 8 kt as not kiteable', () => expect(score(9.2, 270).score).toBe(0));
});

describe('hiking around an afternoon thunderstorm', () => {
  const spot: Spot = { name: 'Springfield', lat: 37.209, lon: -93.2923 };
  const tz = 'America/Chicago';
  const bundle = synthBundle({
    start: localMidnight('2026-09-24', tz), tz, lat: spot.lat, lon: spot.lon,
    base: { ...MILD, temp: 66, feels: 66 },
    at: ({ hour, day: d }) => (d === 0 && hour >= 13 && hour < 18 ? { weatherCode: 95, precip: 0.3, precipProb: 80, cape: 2000 } : undefined),
  });
  const result = scoreActivity(bundle, spot, PROFILE_BY_ID.hike);

  it('picks the morning and still rates the day highly', () => {
    const d = day(result.days, 0);
    expect(d.score).toBeGreaterThanOrEqual(85);
    expect(localParts(d.window!.end, tz).hour).toBeLessThanOrEqual(13);
  });

  it('vetoes the storm hours outright', () => {
    const storm = result.hours.filter((h) => localParts(h.t, tz).date === '2026-09-24' && localParts(h.t, tz).hour === 15);
    expect(storm[0].score).toBe(0);
    expect(storm[0].veto).toBe('Thunderstorms');
  });
});

describe('availability', () => {
  it('only scores the days you are free', () => {
    const bundle = synthBundle({ start: SEP24, days: 3, base: surfDay() });
    const days = scoreActivity(bundle, OB, PROFILE_BY_ID.surf, { availability: parseAvailability('weekends') }).days;
    expect(days.map((d) => d.score !== null)).toEqual([false, false, true]); // Thu, Fri, Sat
    expect(days[0].note).toMatch(/free time/);
  });

  it('clips the window to after-work hours', () => {
    const bundle = synthBundle({ start: SEP24, days: 1, base: surfDay() });
    const d = scoreActivity(bundle, OB, PROFILE_BY_ID.surf, { availability: parseAvailability('mon-fri 17-21') }).days[0];
    expect(localParts(d.window!.start, SF.tz).hour).toBeGreaterThanOrEqual(17);
  });
});

describe('night sky', () => {
  const spot: Spot = { name: 'Cherry Springs', lat: 41.6628, lon: -77.8236 };
  const tz = 'America/New_York';
  const nightOf = (phase: number) => {
    const t = SearchMoonPhase(phase, new Date('2026-06-01'), 40)!.date.getTime() / 1000;
    return localMidnight(localParts(t, tz).date, tz);
  };
  const run = (start: number, id = 'stargazing', extra: object = {}) =>
    scoreActivity(synthBundle({ start, tz, lat: spot.lat, lon: spot.lon, base: { ...MILD, temp: 58, ...extra } }), spot, PROFILE_BY_ID[id]).days;

  it('rates a clear new-moon night Golden, spanning midnight on the evening date', () => {
    const start = nightOf(0);
    // The bundle starts at midnight, so days[0] is the tail of the previous night.
    const d = run(start).find((x) => x.date === localParts(start, tz).date)!;
    expect(d.score).toBeGreaterThanOrEqual(85);
    expect(localParts(d.window!.start, tz).date).toBe(d.date);
    expect(d.window!.end).toBeGreaterThan(start + 24 * 3600);
  });

  const evening = (start: number, id?: string, extra?: object) => run(start, id, extra).find((x) => x.date === localParts(start, tz).date)!;

  it('marks a clear full-moon night down for the glare', () => {
    expect(evening(nightOf(180)).score).toBeLessThan(60);
  });

  it('marks a cloudy night down', () => {
    expect(evening(nightOf(0), 'stargazing', { cloud: 90 }).score).toBeLessThan(40);
  });

  it('only chases aurora when Kp clears the local threshold', () => {
    const duluth: Spot = { name: 'Duluth', lat: 46.79, lon: -92.1 };
    const dtz = 'America/Chicago';
    const t = SearchMoonPhase(0, new Date('2026-06-01'), 40)!.date.getTime() / 1000;
    const start = localMidnight(localParts(t, dtz).date, dtz);
    const aurora = (kp: number) =>
      scoreActivity(synthBundle({ start, tz: dtz, lat: duluth.lat, lon: duluth.lon, base: { ...MILD, kp } }), duluth, PROFILE_BY_ID.aurora)
        .days.find((x) => x.date === localParts(start, dtz).date)!.score!;
    expect(aurora(7)).toBeGreaterThanOrEqual(85);
    expect(aurora(2)).toBeLessThan(50);
  });
});

describe('ski', () => {
  const breck: Spot = { name: 'Breckenridge', lat: 39.4808, lon: -106.0667, elevation: 11000 };
  const tz = 'America/Denver';
  const start = localMidnight('2027-01-14', tz);
  const run = (opts: { snowOvernight?: boolean; base?: number }) =>
    scoreActivity(
      synthBundle({
        start, tz, lat: breck.lat, lon: breck.lon, elevation: 11000,
        base: { ...MILD, temp: 25, feels: 18, windSpeed: 8, snowfall: 0, snowDepth: 0 },
        at: ({ hour, day: d }) => (opts.snowOvernight && d === 1 && hour < 6 ? { snowfall: 1.5, visibility: 0.5, cloud: 100 } : undefined),
        snowBase: opts.base === undefined ? { depthIn: 40, station: 'SNOTEL test', date: '2027-01-14' } : { depthIn: opts.base, station: 'SNOTEL test', date: '2027-01-14' },
      }),
      breck,
      PROFILE_BY_ID.ski,
    ).days[1];

  it('calls 9 inches overnight on a 40" base a powder day', () => {
    const d = run({ snowOvernight: true });
    expect(d.score).toBeGreaterThanOrEqual(85);
    expect(d.reasons.map((r) => r.text).join(' ')).toMatch(/9" fresh snow/);
  });
  it('rates a bluebird groomer day as decent, not great', () => {
    const s = run({}).score!;
    expect(s).toBeGreaterThanOrEqual(60);
    expect(s).toBeLessThan(85);
  });
  it('scores 0 with no snow on the ground', () => expect(run({ base: 0 }).score).toBe(0));
});

describe('fishing', () => {
  it('prefers slowly falling pressure to a sharp rise', () => {
    const run = (hpaPerHour: number) =>
      scoreActivity(
        synthBundle({ start: SEP24, base: { ...MILD }, at: ({ t }) => ({ pressure: 1016 + ((t - SEP24) / 3600) * hpaPerHour }) }),
        OB,
        PROFILE_BY_ID.fishing,
      ).days[1].score!;
    expect(run(-0.4)).toBeGreaterThan(run(1.2));
  });
});

describe('hunting', () => {
  it('only uses legal shooting light', () => {
    const tz = 'America/Chicago';
    const spot: Spot = { name: 'Springfield', lat: 37.2, lon: -93.3 };
    const { hours } = scoreHours(synthBundle({ start: localMidnight('2026-11-07', tz), tz, lat: spot.lat, lon: spot.lon, base: MILD }), spot, PROFILE_BY_ID.hunting);
    const eligibleHours = hours.filter((h) => h.eligible).map((h) => localParts(h.t, tz).hour);
    expect(eligibleHours.length).toBeGreaterThan(20);
    expect(eligibleHours.every((h) => h >= 6 && h <= 17)).toBe(true);
  });
});

describe('alerts', () => {
  const alertAt = (event: string, fromHour: number, toHour: number) => ({
    event, severity: 'Severe', onset: SEP24 + fromHour * 3600, ends: SEP24 + toHour * 3600,
  });

  it('vetoes hours under a Tornado Warning and routes around them', () => {
    const bundle = synthBundle({ start: SEP24, base: surfDay(), alerts: [alertAt('Tornado Warning', 6, 13)] });
    const { hours, days } = scoreActivity(bundle, OB, PROFILE_BY_ID.surf);
    expect(hours[9].score).toBe(0);
    expect(hours[9].veto).toBe('Tornado Warning');
    expect(days[0].window!.start).toBeGreaterThanOrEqual(SEP24 + 13 * 3600);
  });

  it('shows non-veto alerts as cautions', () => {
    const bundle = synthBundle({ start: SEP24, base: surfDay(), alerts: [alertAt('Small Craft Advisory', 0, 24)] });
    const d = scoreActivity(bundle, OB, PROFILE_BY_ID.surf).days[0];
    expect(d.reasons).toContainEqual({ key: 'alert', text: 'Small Craft Advisory', tone: 'caution' });
  });
});

describe('confidence and missing data', () => {
  it('drops confidence with lead time', () => {
    const days = scoreActivity(synthBundle({ start: SEP24, days: 12, base: surfDay() }), OB, PROFILE_BY_ID.surf).days;
    expect([days[1].confidence, days[5].confidence, days[10].confidence]).toEqual(['high', 'medium', 'low']);
  });

  it('flags data that runs out, stays quiet about data that never applied', () => {
    const river: Spot = { name: 'River', lat: 36.8, lon: -93.46, water: 'river', prefs: { paddle: { riverFlow: { ideal: [250, 1500], ok: [120, 3500] } } } };
    const tz = 'America/Chicago';
    const start = localMidnight('2026-09-24', tz);
    const bundle = synthBundle({
      start, tz, lat: river.lat, lon: river.lon,
      base: { ...MILD, temp: 72 },
      at: ({ day: d }) => ({ riverFlow: d === 0 ? 600 : null }),
    });
    const days = scoreActivity(bundle, river, PROFILE_BY_ID.paddle).days;
    const text = (d: DayResult) => d.reasons.map((r) => r.text).join(' | ');
    expect(text(days[0])).not.toMatch(/unknown/);
    expect(text(days[1])).toMatch(/River flow unknown this far out/);
    expect(text(days[1])).not.toMatch(/Waves unknown/);
    expect(days[1].score!).toBeLessThan(days[0].score!);
  });
});

describe('resolveFactors', () => {
  it('layers preset, spot prefs, then user overrides', () => {
    const spot: Spot = { ...OB, prefs: { surf: { surfHeight: { ideal: [2, 5], ok: [1, 7] } } } };
    const base = resolveFactors(PROFILE_BY_ID.surf, spot, { skill: 'beginner' }).find((f) => f.key === 'surfHeight')!;
    expect(base.ideal).toEqual([2, 5]);
    expect(base.hard).toEqual({ min: 0.8, max: 7 });
    const tuned = resolveFactors(PROFILE_BY_ID.surf, spot, { skill: 'beginner', overrides: { surfHeight: { ideal: [3, 4] } } }).find((f) => f.key === 'surfHeight')!;
    expect(tuned.ideal).toEqual([3, 4]);
    expect(tuned.ok).toEqual([1, 7]);
  });

  it('lets a spot add a factor the profile lacks, for that activity only', () => {
    const spot: Spot = { ...OB, prefs: { surf: { tide: { ideal: [1, 4], ok: [-0.5, 5.5] } } } };
    expect(resolveFactors(PROFILE_BY_ID.surf, spot).some((f) => f.key === 'tide')).toBe(true);
    expect(resolveFactors(PROFILE_BY_ID.run, spot).some((f) => f.key === 'tide')).toBe(false);
  });
});
