// Which data source each factor needs. Kept apart from factors.ts so server code
// (the API building bundles) never loads the astronomy library.

import type { FactorKey } from './types.js';

/** Where a factor's data comes from, beyond the base weather forecast. */
export type SourceGroup = 'weather' | 'marine' | 'tides' | 'river' | 'kp' | 'air' | 'snotel';

export const FACTOR_SOURCE: Record<FactorKey, SourceGroup> = {
  temp: 'weather',
  feels: 'weather',
  dewpoint: 'weather',
  humidity: 'weather',
  dewSpread: 'weather',
  precip: 'weather',
  precipProb: 'weather',
  rain: 'weather',
  windSpeed: 'weather',
  windKt: 'weather',
  gust: 'weather',
  gustSpreadKt: 'weather',
  onshoreMph: 'weather',
  kiteAngle: 'weather',
  scentAngle: 'weather',
  surfHeight: 'marine',
  swellPeriod: 'marine',
  waveHeight: 'marine',
  waterTemp: 'marine',
  tide: 'tides',
  tideMovement: 'tides',
  riverFlow: 'river',
  pressureTrend3h: 'weather',
  pressureRise12h: 'weather',
  tempDrop24h: 'weather',
  snow24: 'weather',
  snowDepthIn: 'snotel',
  visibility: 'weather',
  cloud: 'weather',
  uv: 'weather',
  aqi: 'air',
  lightning: 'weather',
  sunAlt: 'weather',
  moonGlare: 'weather',
  moonPhaseStrength: 'weather',
  solunar: 'weather',
  kpMargin: 'kp',
  jetWind: 'weather',
};
