// Turns a ForecastBundle + activity profile into hourly Joe Scores, best windows and day scores.

import { SHARED_VETO_ALERTS } from './alerts.js';
import { inLegalLight } from './astro.js';
import { explain } from './explain.js';
import { FACTORS, prepare, type Ctx } from './factors.js';
import { rangeScore, weightedGeoMean } from './math.js';
import { localParts } from './time.js';
import type {
  ActivityResult, Confidence, DayResult, FactorKey, FactorResult, FactorSpec, ForecastBundle,
  HourScore, Label, Profile, Range, ScoreOptions, Spot, Window,
} from './types.js';

/** Weight for factors a spot pref adds on its own (e.g. a preferred tide or river flow range). */
const SPOT_FACTOR_WEIGHT: Partial<Record<FactorKey, number>> = { riverFlow: 2.5, tide: 1.5 };

export const DEFAULT_THRESHOLD = 55;
/**
 * Score for a factor that applies at this spot but has no data for this hour
 * (e.g. river flow past its 5-day forecast). Unknown shouldn't beat a known good value.
 */
export const UNKNOWN_SCORE = 0.7;
const HOUR = 3600;

export function labelFor(score: number): Label {
  return score >= 85 ? 'Golden' : score >= 70 ? 'Solid' : score >= 50 ? 'Meh' : 'Skip';
}

/** Profile defaults → skill preset → spot prefs for this activity → user overrides. */
export function resolveFactors(profile: Profile, spot: Spot, opts: ScoreOptions = {}): FactorSpec[] {
  const preset = opts.skill ? profile.presets?.[opts.skill] : undefined;
  const spotPrefs = spot.prefs?.[profile.id] ?? {};
  const specs = profile.factors.map((f) => ({ ...f, ...preset?.[f.key], ...spotPrefs[f.key], ...opts.overrides?.[f.key] }));
  for (const [key, range] of Object.entries(spotPrefs) as [FactorKey, Range | undefined][]) {
    if (!range || specs.some((s) => s.key === key)) continue;
    specs.push({ key, weight: SPOT_FACTOR_WEIGHT[key] ?? 1.5, ...range, ...opts.overrides?.[key] });
  }
  return specs.filter((s) => s.weight > 0);
}

function inGate(profile: Profile, ctx: Ctx, i: number, opts: ScoreOptions): boolean {
  const alt = ctx.astro.sunAlt[i];
  switch (profile.gate) {
    case 'any': return true;
    case 'daylight': return alt > -0.833;
    case 'civil': return alt > -6;
    case 'dark': return alt < -12;
    case 'overnight': return ctx.local[i].hour >= 18 || ctx.local[i].hour < 9;
    case 'legal-light':
      return inLegalLight(ctx.bundle.time[i] + HOUR / 2, ctx.astro.sunrises, ctx.astro.sunsets, opts.legalLightMinutes ?? 30);
  }
}

function available(ctx: Ctx, i: number, opts: ScoreOptions): boolean {
  if (!opts.availability?.length) return true;
  const { weekday, hour } = ctx.local[i];
  return opts.availability.some((r) => r.days.includes(weekday) && hour >= r.from && hour < r.to);
}

export interface HourScoring {
  ctx: Ctx;
  specs: FactorSpec[];
  hours: HourScore[];
  /**
   * Whether each factor has data anywhere in the bundle. Factors with none don't apply at
   * this spot (no tide station, no wave model on a lake) and are left out entirely.
   */
  applies: boolean[];
}

export function scoreHours(bundle: ForecastBundle, spot: Spot, profile: Profile, opts: ScoreOptions = {}): HourScoring {
  const ctx = prepare(bundle, spot);
  const specs = resolveFactors(profile, spot, opts);
  const now = Math.floor((opts.now ?? bundle.generatedAt) / HOUR) * HOUR;
  const vetoAlerts = new Set([...SHARED_VETO_ALERTS, ...(profile.vetoAlerts ?? [])]);
  const values = bundle.time.map((_, i) => specs.map((spec) => FACTORS[spec.key].compute(ctx, i)));
  const applies = specs.map((_, k) => values.some((v) => v[k] !== null));

  const hours = bundle.time.map((t, i): HourScore => {
    const factors: FactorResult[] = specs.map((spec, k) => {
      const value = values[i][k];
      const s = value !== null ? rangeScore(value, spec) : applies[k] ? UNKNOWN_SCORE : null;
      return { key: spec.key, value, s, weight: spec.weight };
    });
    const eligible = t >= now && inGate(profile, ctx, i, opts) && available(ctx, i, opts);

    if (specs.some((spec, k) => spec.required && factors[k].value === null)) {
      return { t, score: null, eligible, factors };
    }
    let veto: string | undefined;
    specs.forEach((spec, k) => {
      const v = factors[k].value;
      if (veto || v === null || !spec.hard) return;
      if ((spec.hard.min !== undefined && v < spec.hard.min) || (spec.hard.max !== undefined && v > spec.hard.max)) {
        veto = FACTORS[spec.key].describe(v, ctx, i);
      }
    });
    const alert = bundle.alerts?.find((a) => vetoAlerts.has(a.event) && a.onset < t + HOUR && a.ends > t);
    if (!veto && alert) veto = alert.event;

    const scored = factors.filter((f): f is FactorResult & { s: number } => f.s !== null);
    const score = veto ? 0 : Math.round(100 * weightedGeoMean(scored));
    return { t, score: Number.isNaN(score) ? null : score, eligible, factors, veto };
  });
  return { ctx, specs, hours, applies };
}

function dayKey(profile: Profile, ctx: Ctx, i: number): string {
  return profile.night ? localParts(ctx.bundle.time[i] - 12 * HOUR, ctx.bundle.tz).date : ctx.local[i].date;
}

function confidenceFor(leadSeconds: number, missingShare: number): Confidence {
  const levels: Confidence[] = ['high', 'medium', 'low'];
  const days = leadSeconds / 86400;
  let k = days < 3 ? 0 : days < 7 ? 1 : 2;
  if (missingShare >= 0.15) k = Math.min(2, k + 1);
  return levels[k];
}

/** Best contiguous window in one day's hours, or a note saying why there isn't one. */
function bestWindow(hours: HourScore[], idx: number[], minHours: number, threshold: number): { win: Window; peak: number[] } | { note: string } {
  const eligible = idx.filter((i) => hours[i].eligible);
  if (!eligible.length) return { note: 'Outside your free time or the activity hours' };
  const scoredIdx = eligible.filter((i) => hours[i].score !== null);
  if (!scoredIdx.length) return { note: 'No forecast data this far out' };

  const runs: number[][] = [];
  for (const i of scoredIdx) {
    const run = runs[runs.length - 1];
    if (run && i === run[run.length - 1] + 1 && hours[i].t - hours[i - 1].t === HOUR) run.push(i);
    else runs.push([i]);
  }

  let best: { run: number[]; start: number; mean: number } | null = null;
  for (const run of runs) {
    if (run.length < minHours) continue;
    for (let s = 0; s + minHours <= run.length; s++) {
      let sum = 0;
      for (let k = s; k < s + minHours; k++) sum += hours[run[k]].score!;
      const mean = sum / minHours;
      if (!best || mean > best.mean) best = { run, start: s, mean };
    }
  }
  if (!best) return { note: `No ${minHours}-hour stretch available` };

  const { run, start, mean } = best;
  const floor = Math.max(threshold, mean - 12);
  let lo = start;
  let hi = start + minHours - 1;
  while (lo > 0 && hours[run[lo - 1]].score! >= floor) lo--;
  while (hi < run.length - 1 && hours[run[hi + 1]].score! >= floor) hi++;
  const score = Math.round(mean);
  const peak = run.slice(start, start + minHours);
  return {
    win: {
      start: hours[run[lo]].t,
      end: hours[run[hi]].t + HOUR,
      peakStart: hours[peak[0]].t,
      peakEnd: hours[peak[peak.length - 1]].t + HOUR,
      score,
    },
    peak,
  };
}

export function scoreActivity(bundle: ForecastBundle, spot: Spot, profile: Profile, opts: ScoreOptions = {}): ActivityResult {
  const { ctx, specs, hours, applies } = scoreHours(bundle, spot, profile, opts);
  const now = Math.floor((opts.now ?? bundle.generatedAt) / HOUR) * HOUR;
  const threshold = opts.threshold ?? DEFAULT_THRESHOLD;

  const groups = new Map<string, number[]>();
  hours.forEach((h, i) => {
    if (h.t + HOUR <= now) return;
    const key = dayKey(profile, ctx, i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(i);
  });

  const days: DayResult[] = [...groups].map(([date, idx]) => {
    const found = bestWindow(hours, idx, profile.minHours, threshold);
    if ('note' in found) return { date, score: null, label: null, window: null, confidence: null, reasons: [], note: found.note };
    const { win, peak } = found;
    const totalWeight = specs.reduce((a, s, k) => a + (applies[k] ? s.weight : 0), 0);
    const missing = peak.reduce((a, i) => a + hours[i].factors.reduce((w, f, k) => w + (applies[k] && f.value === null ? f.weight : 0), 0), 0);
    return {
      date,
      score: win.score,
      label: labelFor(win.score),
      window: win,
      confidence: confidenceFor(win.peakStart - now, missing / (peak.length * totalWeight)),
      reasons: explain(ctx, specs, hours, peak, win, profile, applies),
    };
  });

  return { profileId: profile.id, hours, days };
}

const span = (d: DayResult) => (d.window ? d.window.end - d.window.start : 0);

/** Top days, best first; ties go to the longer window, then the sooner day. */
export function bestDays(result: ActivityResult, n = 5): DayResult[] {
  return result.days
    .filter((d) => d.score !== null)
    .sort((a, b) => b.score! - a.score! || span(b) - span(a) || a.date.localeCompare(b.date))
    .slice(0, n);
}
