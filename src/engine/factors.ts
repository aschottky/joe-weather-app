// Factor registry: how each scorable value is derived from a ForecastBundle for
// one hour, and how it reads as a reason chip.

import { computeAstro, geomagneticLatitude, kpNeeded, type AstroHours } from './astro.js';
import { angDiff, compass, outsideWindow, toRad } from './math.js';
import { tideAt, type TideAt } from './tide.js';
import { localParts, type LocalParts } from './time.js';
import type { FactorKey, ForecastBundle, SeriesKey, Spot } from './types.js';

export interface Ctx {
  bundle: ForecastBundle;
  spot: Spot;
  n: number;
  astro: AstroHours;
  tides: (TideAt | null)[];
  local: LocalParts[];
  geomagLat: number;
  s: (key: SeriesKey, i: number) => number | null;
}

const ctxCache = new WeakMap<ForecastBundle, Map<string, Ctx>>();

/** Precompute per-hour astronomy, tides and local time. Cached per bundle + spot. */
export function prepare(bundle: ForecastBundle, spot: Spot): Ctx {
  const key = JSON.stringify(spot);
  let byspot = ctxCache.get(bundle);
  if (!byspot) ctxCache.set(bundle, (byspot = new Map()));
  const hit = byspot.get(key);
  if (hit) return hit;

  const { time, tz } = bundle;
  const ctx: Ctx = {
    bundle,
    spot,
    n: time.length,
    astro: computeAstro(time, spot.lat, spot.lon, spot.elevation ?? bundle.elevation ?? 0),
    tides: time.map((t) => (bundle.tides?.length ? tideAt(t + 1800, bundle.tides) : null)),
    local: time.map((t) => localParts(t, tz)),
    geomagLat: geomagneticLatitude(spot.lat, spot.lon),
    s: (k, i) => {
      const v = bundle.series[k]?.[i];
      return v === undefined || v === null || Number.isNaN(v) ? null : v;
    },
  };
  byspot.set(key, ctx);
  return ctx;
}

export type { SourceGroup } from './sources-map.js';

interface FactorDef {
  label: string;
  unit: string;
  compute(c: Ctx, i: number): number | null;
  describe(v: number, c: Ctx, i: number): string;
}

const r = Math.round;
const MPH_TO_KT = 0.868976;

const lag = (c: Ctx, key: SeriesKey, i: number, hours: number) => {
  const now = c.s(key, i);
  const then = i - hours >= 0 ? c.s(key, i - hours) : null;
  return now === null || then === null ? null : now - then;
};

// ---- Surf: estimate breaking wave face height from the swell trains ----

/** Komar & Gaughan breaker height from deep-water height (ft) and period (s). */
export function breakingHeightFt(heightFt: number, periodS: number): number {
  const h0 = heightFt * 0.3048;
  const hb = 0.39 * 9.81 ** 0.2 * (periodS * h0 * h0) ** 0.4;
  return hb / 0.3048;
}

/** 1 inside the swell window, fading to 0 at 45° outside it. */
function exposure(dir: number, spot: Spot): number {
  if (!spot.swellWindow) return 1;
  const off = outsideWindow(dir, spot.swellWindow);
  return off === 0 ? 1 : Math.max(0, Math.cos(toRad(Math.min(90, off * 2))));
}

interface SwellTrain { height: number; period: number; dir: number; breaking: number }

export function swellTrains(c: Ctx, i: number): SwellTrain[] {
  const out: SwellTrain[] = [];
  for (const [h, p, d] of [['swellHeight', 'swellPeriod', 'swellDir'], ['swell2Height', 'swell2Period', 'swell2Dir']] as const) {
    const height = c.s(h, i);
    const period = c.s(p, i);
    const dir = c.s(d, i);
    if (height === null || period === null || dir === null || height <= 0 || period <= 0) continue;
    const breaking = breakingHeightFt(height * exposure(dir, c.spot), period) * (c.spot.surfScale ?? 1);
    out.push({ height, period, dir, breaking });
  }
  return out.sort((a, b) => b.breaking - a.breaking);
}

function surfHeight(c: Ctx, i: number): number | null {
  if (c.s('swellHeight', i) === null) return null;
  const trains = swellTrains(c, i);
  return Math.sqrt(trains.reduce((sum, t) => sum + t.breaking ** 2, 0));
}

function lightning(c: Ctx, i: number): number | null {
  const code = c.s('weatherCode', i);
  const cape = c.s('cape', i);
  const pop = c.s('precipProb', i) ?? 0;
  if (code === null && cape === null) return null;
  if (code !== null && code >= 95) return 1;
  if (cape !== null && cape >= 1500 && pop >= 40) return 0.6;
  if (cape !== null && cape >= 800 && pop >= 30) return 0.3;
  return 0;
}

function tideWord(c: Ctx, i: number): string {
  const t = c.tides[i];
  if (!t) return '';
  const level = t.level < 0.33 ? 'Low' : t.level < 0.67 ? 'Mid' : 'High';
  const move = Math.abs(t.rate) < 0.15 ? 'slack' : t.rate > 0 ? 'rising' : 'falling';
  return `${level} tide ${move}`;
}

const PHASES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const moonPhaseName = (angle: number) => PHASES[Math.round(angle / 45) % 8];

function windWords(c: Ctx, i: number): string {
  const dir = c.s('windDir', i);
  return dir === null ? '' : ` ${compass(dir)}`;
}

export const FACTORS: Record<FactorKey, FactorDef> = {
  temp: { label: 'Temperature', unit: '°F', compute: (c, i) => c.s('temp', i), describe: (v) => `${r(v)}°F` },
  feels: { label: 'Feels like', unit: '°F', compute: (c, i) => c.s('feels', i), describe: (v) => `Feels like ${r(v)}°F` },
  dewpoint: {
    label: 'Dew point', unit: '°F', compute: (c, i) => c.s('dewpoint', i),
    describe: (v) => (v >= 65 ? `Muggy (dew point ${r(v)}°F)` : `Dew point ${r(v)}°F`),
  },
  humidity: { label: 'Humidity', unit: '%', compute: (c, i) => c.s('humidity', i), describe: (v) => `${r(v)}% humidity` },
  dewSpread: {
    label: 'Dew risk', unit: '°F',
    compute: (c, i) => {
      const t = c.s('temp', i), d = c.s('dewpoint', i);
      return t === null || d === null ? null : t - d;
    },
    describe: (v) => (v < 5 ? 'Dew likely on gear' : 'Dry air'),
  },
  precip: {
    label: 'Rain', unit: 'in/hr', compute: (c, i) => c.s('precip', i),
    describe: (v) => (v < 0.01 ? 'Dry' : `Rain ${v.toFixed(2)} in/hr`),
  },
  precipProb: { label: 'Rain chance', unit: '%', compute: (c, i) => c.s('precipProb', i), describe: (v) => `${r(v)}% chance of rain` },
  rain: {
    label: 'Rain on snow', unit: 'in/hr',
    compute: (c, i) => {
      const t = c.s('temp', i), p = c.s('precip', i);
      return t === null || p === null ? null : t > 34 ? p : 0;
    },
    describe: (v) => (v > 0.005 ? 'Rain on the snow' : 'No rain'),
  },
  windSpeed: {
    label: 'Wind', unit: 'mph', compute: (c, i) => c.s('windSpeed', i),
    describe: (v, c, i) => `Wind ${r(v)} mph${windWords(c, i)}`,
  },
  windKt: {
    label: 'Wind', unit: 'kt',
    compute: (c, i) => {
      const w = c.s('windSpeed', i);
      return w === null ? null : w * MPH_TO_KT;
    },
    describe: (v, c, i) => `${r(v)} kt${windWords(c, i)}`,
  },
  gust: { label: 'Gusts', unit: 'mph', compute: (c, i) => c.s('gust', i), describe: (v) => `Gusts ${r(v)} mph` },
  gustSpreadKt: {
    label: 'Gustiness', unit: 'kt',
    compute: (c, i) => {
      const g = c.s('gust', i), w = c.s('windSpeed', i);
      return g === null || w === null ? null : Math.max(0, g - w) * MPH_TO_KT;
    },
    describe: (v) => (v > 9 ? `Gusty (+${r(v)} kt)` : 'Steady wind'),
  },
  onshoreMph: {
    label: 'Wind vs. beach', unit: 'mph',
    compute: (c, i) => {
      const w = c.s('windSpeed', i), d = c.s('windDir', i);
      if (w === null || d === null || c.spot.facing === undefined) return null;
      return w * Math.cos(toRad(d - c.spot.facing));
    },
    describe: (_v, c, i) => {
      const w = c.s('windSpeed', i) ?? 0;
      const d = c.s('windDir', i) ?? 0;
      if (w < 4) return `Glassy (${r(w)} mph)`;
      const a = angDiff(d, c.spot.facing ?? 0);
      const kind = a > 125 ? 'Offshore' : a < 55 ? 'Onshore' : 'Cross-shore';
      return `${kind} ${r(w)} mph`;
    },
  },
  kiteAngle: {
    label: 'Wind angle', unit: '°',
    compute: (c, i) => {
      const d = c.s('windDir', i);
      return d === null || c.spot.facing === undefined ? null : angDiff(d, c.spot.facing);
    },
    describe: (v) => (v < 30 ? 'Straight onshore' : v < 70 ? 'Side-on wind' : v <= 110 ? 'Side-shore wind' : 'Offshore wind (unsafe)'),
  },
  scentAngle: {
    label: 'Wind vs. stand', unit: '°',
    compute: (c, i) => {
      const d = c.s('windDir', i);
      return d === null || c.spot.standFacing === undefined ? null : angDiff(d, c.spot.standFacing);
    },
    describe: (v) => (v < 45 ? 'Wind in your face' : v < 110 ? 'Crosswind' : 'Wind at your back'),
  },
  surfHeight: {
    label: 'Surf', unit: 'ft', compute: surfHeight,
    describe: (v, c, i) => {
      if (v < 1) return 'Flat';
      const lo = Math.max(1, Math.floor(v));
      const top = swellTrains(c, i)[0];
      const swell = top ? ` · ${compass(top.dir)} ${top.height.toFixed(1)}ft @ ${r(top.period)}s` : '';
      return `${lo}–${lo + 1} ft${swell}`;
    },
  },
  swellPeriod: {
    label: 'Swell period', unit: 's',
    compute: (c, i) => swellTrains(c, i)[0]?.period ?? null,
    describe: (v) => (v >= 12 ? `Long-period swell (${r(v)}s)` : v >= 9 ? `${r(v)}s swell` : `Short-period windswell (${r(v)}s)`),
  },
  waveHeight: { label: 'Waves', unit: 'ft', compute: (c, i) => c.s('waveHeight', i), describe: (v) => `Waves ${v.toFixed(1)} ft` },
  waterTemp: { label: 'Water temp', unit: '°F', compute: (c, i) => c.s('sst', i), describe: (v) => `Water ${r(v)}°F` },
  tide: {
    label: 'Tide', unit: 'ft', compute: (c, i) => c.tides[i]?.height ?? null,
    describe: (v, c, i) => `${tideWord(c, i)} (${v.toFixed(1)} ft)`,
  },
  tideMovement: {
    label: 'Tide movement', unit: 'ft/hr',
    compute: (c, i) => (c.tides[i] ? Math.abs(c.tides[i]!.rate) : null),
    describe: (v, c, i) => (v > 0.3 ? `Tide moving (${tideWord(c, i).toLowerCase()})` : 'Slack tide'),
  },
  riverFlow: { label: 'River flow', unit: 'cfs', compute: (c, i) => c.s('riverFlow', i), describe: (v) => `River ${r(v).toLocaleString('en-US')} cfs` },
  pressureTrend3h: {
    label: 'Pressure trend', unit: 'hPa/3h', compute: (c, i) => lag(c, 'pressure', i, 3),
    describe: (v) => (v < -1.5 ? 'Pressure dropping fast' : v < -0.3 ? 'Pressure falling slowly' : v > 1 ? 'Pressure rising' : 'Steady pressure'),
  },
  pressureRise12h: {
    label: 'Front', unit: 'hPa/12h', compute: (c, i) => lag(c, 'pressure', i, 12),
    describe: (v) => (v >= 4 ? 'Cold front just passed' : v >= 1.5 ? 'Pressure rising' : v <= -3 ? 'Front moving in' : 'Steady pressure'),
  },
  tempDrop24h: {
    label: 'Temp change', unit: '°F/24h', compute: (c, i) => lag(c, 'temp', i, 24),
    describe: (v) => (v <= -4 ? `${r(-v)}° cooler than yesterday` : v >= 4 ? `${r(v)}° warmer than yesterday` : 'Same temps as yesterday'),
  },
  snow24: {
    label: 'Fresh snow', unit: 'in',
    compute: (c, i) => {
      let sum = 0;
      let seen = 0;
      for (let k = Math.max(0, i - 23); k <= i; k++) {
        const v = c.s('snowfall', k);
        if (v !== null) { sum += v; seen++; }
      }
      return seen ? sum : null;
    },
    describe: (v) => (v >= 1 ? `${r(v)}" fresh snow` : 'No new snow'),
  },
  snowDepthIn: {
    label: 'Base depth', unit: 'in',
    compute: (c, i) => c.bundle.snowBase?.depthIn ?? c.s('snowDepth', i),
    describe: (v, c) => `${r(v)}" base${c.bundle.snowBase ? ` (${c.bundle.snowBase.station})` : ''}`,
  },
  visibility: {
    label: 'Visibility', unit: 'mi', compute: (c, i) => c.s('visibility', i),
    describe: (v) => (v >= 10 ? 'Clear visibility' : `${v.toFixed(1)} mi visibility`),
  },
  cloud: {
    label: 'Clouds', unit: '%', compute: (c, i) => c.s('cloud', i),
    describe: (v) => (v < 15 ? 'Clear skies' : v < 50 ? `Partly cloudy (${r(v)}%)` : v < 85 ? `Mostly cloudy (${r(v)}%)` : 'Overcast'),
  },
  uv: { label: 'UV', unit: '', compute: (c, i) => c.s('uv', i), describe: (v) => `UV ${r(v)}` },
  aqi: { label: 'Air quality', unit: 'AQI', compute: (c, i) => c.s('aqi', i), describe: (v) => (v <= 50 ? `Clean air (AQI ${r(v)})` : `AQI ${r(v)}`) },
  lightning: {
    label: 'Storms', unit: '', compute: lightning,
    describe: (v) => (v >= 1 ? 'Thunderstorms' : v >= 0.5 ? 'Storm risk' : v > 0 ? 'Slight storm risk' : 'No storms'),
  },
  sunAlt: {
    label: 'Sun', unit: '°', compute: (c, i) => c.astro.sunAlt[i],
    describe: (v) => (v < -18 ? 'Full darkness' : v < -6 ? 'Twilight' : v < 15 ? 'Dawn/dusk light' : 'Sun high'),
  },
  moonGlare: {
    label: 'Moonlight', unit: '',
    compute: (c, i) => (c.astro.moonAlt[i] > 0 ? c.astro.moonIllum[i] : 0),
    describe: (v) => (v < 0.05 ? 'Moon down' : `Moon ${r(v * 100)}% lit`),
  },
  moonPhaseStrength: {
    label: 'Moon phase', unit: '',
    compute: (c, i) => Math.abs(Math.cos(toRad(c.astro.moonPhase[i]))),
    describe: (_v, c, i) => moonPhaseName(c.astro.moonPhase[i]),
  },
  solunar: {
    label: 'Solunar', unit: '', compute: (c, i) => c.astro.solunar[i],
    describe: (v) => (v >= 1 ? 'Major solunar period' : v >= 0.75 ? 'Minor solunar period' : v >= 0.5 ? 'Near a solunar peak' : 'Between solunar peaks'),
  },
  kpMargin: {
    label: 'Aurora (Kp)', unit: 'Kp',
    compute: (c, i) => {
      const kp = c.s('kp', i);
      return kp === null ? null : kp - kpNeeded(c.geomagLat);
    },
    describe: (_v, c, i) => `Kp ${(c.s('kp', i) ?? 0).toFixed(1)} (need ${kpNeeded(c.geomagLat).toFixed(1)} here)`,
  },
  jetWind: {
    label: 'Upper air', unit: 'mph', compute: (c, i) => c.s('jetWind', i),
    describe: (v) => (v > 90 ? 'Jet stream overhead (twinkly stars)' : 'Steady upper air'),
  },
};
