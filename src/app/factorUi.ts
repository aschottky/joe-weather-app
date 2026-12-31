// How each factor appears on the Preferences page and in charts: slider domain, step,
// value formatting and a one-line hint.

import type { FactorKey } from '../engine/index.js';

interface FactorUi {
  domain: [number, number];
  step: number;
  fmt: (v: number) => string;
  hint?: string;
}

const n0 = (u: string) => (v: number) => `${Math.round(v)}${u}`;
const n1 = (u: string) => (v: number) => `${Number(v.toFixed(1))}${u}`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

export const FACTOR_UI: Record<FactorKey, FactorUi> = {
  temp: { domain: [-10, 110], step: 1, fmt: n0('°F') },
  feels: { domain: [-20, 115], step: 1, fmt: n0('°F') },
  dewpoint: { domain: [0, 80], step: 1, fmt: n0('°F'), hint: 'How muggy it feels. Above 65°F is sticky.' },
  humidity: { domain: [0, 100], step: 5, fmt: n0('%') },
  dewSpread: { domain: [0, 30], step: 1, fmt: n0('°F'), hint: 'Gap between temp and dew point. Small gaps mean dew on gear.' },
  precip: { domain: [0, 0.5], step: 0.01, fmt: (v) => `${v.toFixed(2)} in/hr` },
  precipProb: { domain: [0, 100], step: 5, fmt: n0('%') },
  rain: { domain: [0, 0.2], step: 0.005, fmt: (v) => `${v.toFixed(3)} in/hr`, hint: 'Rain falling while it’s above freezing.' },
  windSpeed: { domain: [0, 50], step: 1, fmt: n0(' mph') },
  windKt: { domain: [0, 45], step: 1, fmt: n0(' kt') },
  gust: { domain: [0, 70], step: 1, fmt: n0(' mph') },
  gustSpreadKt: { domain: [0, 25], step: 1, fmt: n0(' kt'), hint: 'How much gusts jump above the average wind.' },
  onshoreMph: { domain: [-30, 30], step: 1, fmt: (v) => (v < 0 ? `${Math.round(-v)} mph offshore` : `${Math.round(v)} mph onshore`), hint: 'Left is offshore (grooms the waves), right is onshore (chops them up).' },
  kiteAngle: { domain: [0, 180], step: 5, fmt: n0('°'), hint: '0° is straight onshore, 90° side-shore, 180° straight offshore.' },
  scentAngle: { domain: [0, 180], step: 5, fmt: n0('°'), hint: '0° means the wind blows from the game toward you.' },
  surfHeight: { domain: [0, 25], step: 0.5, fmt: n1(' ft'), hint: 'Estimated wave face height.' },
  swellPeriod: { domain: [4, 22], step: 1, fmt: n0('s'), hint: 'Longer period means more powerful, organised waves.' },
  waveHeight: { domain: [0, 10], step: 0.5, fmt: n1(' ft') },
  waterTemp: { domain: [40, 90], step: 1, fmt: n0('°F') },
  tide: { domain: [-3, 10], step: 0.5, fmt: n1(' ft') },
  tideMovement: { domain: [0, 4], step: 0.1, fmt: n1(' ft/hr'), hint: 'Moving water tends to get fish feeding.' },
  riverFlow: { domain: [0, 10000], step: 50, fmt: (v) => `${Math.round(v).toLocaleString('en-US')} cfs` },
  pressureTrend3h: { domain: [-6, 6], step: 0.5, fmt: n1(' hPa/3h'), hint: 'Slowly falling pressure often means active fish.' },
  pressureRise12h: { domain: [-15, 20], step: 1, fmt: n0(' hPa/12h'), hint: 'A sharp rise usually means a cold front just passed.' },
  tempDrop24h: { domain: [-40, 20], step: 1, fmt: (v) => (v < 0 ? `${Math.round(-v)}° cooler` : `${Math.round(v)}° warmer`), hint: 'Compared with the same hour yesterday.' },
  snow24: { domain: [0, 36], step: 1, fmt: n0('"'), hint: 'Fresh snow in the last 24 hours.' },
  snowDepthIn: { domain: [0, 150], step: 5, fmt: n0('"') },
  visibility: { domain: [0, 20], step: 0.5, fmt: n1(' mi') },
  cloud: { domain: [0, 100], step: 5, fmt: n0('%') },
  uv: { domain: [0, 12], step: 1, fmt: n0('') },
  aqi: { domain: [0, 300], step: 5, fmt: n0('') },
  lightning: { domain: [0, 1], step: 0.1, fmt: pct, hint: 'Thunderstorm risk.' },
  sunAlt: { domain: [-40, 70], step: 1, fmt: n0('°'), hint: 'Sun height above the horizon. Below −18° is full darkness.' },
  moonGlare: { domain: [0, 1], step: 0.05, fmt: pct, hint: 'How much of a lit moon is up.' },
  moonPhaseStrength: { domain: [0, 1], step: 0.05, fmt: pct, hint: '100% at new and full moon.' },
  solunar: { domain: [0, 1], step: 0.05, fmt: pct, hint: 'Peaks when the moon is overhead or underfoot.' },
  kpMargin: { domain: [-5, 9], step: 0.5, fmt: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)} Kp`, hint: 'Kp above what your latitude needs to see aurora.' },
  jetWind: { domain: [0, 200], step: 5, fmt: n0(' mph'), hint: 'Fast upper-level wind makes stars twinkle and blur.' },
};

export const fmtFactor = (key: FactorKey, v: number | null) => (v === null ? '—' : FACTOR_UI[key].fmt(v));
