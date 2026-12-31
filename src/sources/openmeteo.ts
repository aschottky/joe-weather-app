// Open-Meteo forecast, marine and air-quality APIs.
// The free endpoints are for non-commercial use only; set OPEN_METEO_API_KEY
// (paid plan) before Joe Weather charges anyone, which switches to customer-* hosts.

import type { Series, SeriesKey } from '../engine/types.js';
import { getJson, qs } from './http.js';

interface OmResponse {
  timezone: string;
  elevation: number;
  hourly: Record<string, (number | null)[]> & { time: number[] };
}

export interface OmResult {
  tz: string;
  /** Feet. */
  elevation: number;
  time: number[];
  series: Partial<Record<SeriesKey, Series>>;
}

const key = () => process.env.OPEN_METEO_API_KEY;
const host = (sub: string) => `https://${key() ? 'customer-' : ''}${sub}.open-meteo.com/v1`;

const WEATHER: Record<string, SeriesKey> = {
  temperature_2m: 'temp',
  apparent_temperature: 'feels',
  relative_humidity_2m: 'humidity',
  dew_point_2m: 'dewpoint',
  precipitation: 'precip',
  precipitation_probability: 'precipProb',
  weather_code: 'weatherCode',
  cloud_cover: 'cloud',
  cloud_cover_low: 'cloudLow',
  cloud_cover_mid: 'cloudMid',
  cloud_cover_high: 'cloudHigh',
  visibility: 'visibility',
  cape: 'cape',
  pressure_msl: 'pressure',
  wind_speed_10m: 'windSpeed',
  wind_direction_10m: 'windDir',
  wind_gusts_10m: 'gust',
  wind_speed_250hPa: 'jetWind',
  uv_index: 'uv',
  snowfall: 'snowfall',
  snow_depth: 'snowDepth',
  freezing_level_height: 'freezingLevel',
};

const MARINE: Record<string, SeriesKey> = {
  wave_height: 'waveHeight',
  swell_wave_height: 'swellHeight',
  swell_wave_period: 'swellPeriod',
  swell_wave_direction: 'swellDir',
  secondary_swell_wave_height: 'swell2Height',
  secondary_swell_wave_period: 'swell2Period',
  secondary_swell_wave_direction: 'swell2Dir',
  wind_wave_height: 'windWaveHeight',
  sea_surface_temperature: 'sst',
};

const AIR: Record<string, SeriesKey> = { us_aqi: 'aqi', pm2_5: 'pm25' };

/** Unit fixes on top of Open-Meteo's imperial options: visibility ft → mi, snow depth ft → in. */
const CONVERT: Partial<Record<SeriesKey, (v: number) => number>> = {
  visibility: (v) => v / 5280,
  snowDepth: (v) => v * 12,
};

function mapSeries(res: OmResponse, names: Record<string, SeriesKey>): OmResult {
  const series: Partial<Record<SeriesKey, Series>> = {};
  for (const [om, ours] of Object.entries(names)) {
    const raw = res.hourly[om];
    if (!raw) continue;
    const f = CONVERT[ours];
    series[ours] = raw.map((v) => (v === null ? null : f ? f(v) : v));
  }
  return { tz: res.timezone, elevation: res.elevation / 0.3048, time: res.hourly.time, series };
}

const common = (lat: number, lon: number, days: number) => ({
  latitude: lat.toFixed(4),
  longitude: lon.toFixed(4),
  timezone: 'auto',
  timeformat: 'unixtime',
  forecast_days: days,
  past_days: 1,
  apikey: key(),
});

export async function fetchWeather(lat: number, lon: number, opts: { elevationFt?: number; days?: number; timeoutMs?: number } = {}): Promise<OmResult> {
  const url = `${host('api')}/forecast?${qs({
    ...common(lat, lon, opts.days ?? 16),
    hourly: Object.keys(WEATHER).join(','),
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    precipitation_unit: 'inch',
    elevation: opts.elevationFt === undefined ? undefined : Math.round(opts.elevationFt * 0.3048),
  })}`;
  return mapSeries(await getJson<OmResponse>(url, { timeoutMs: opts.timeoutMs, hedgeAfterMs: 4000 }), WEATHER);
}

export async function fetchMarine(lat: number, lon: number, days = 16): Promise<OmResult> {
  const url = `${host('marine-api')}/marine?${qs({
    ...common(lat, lon, days),
    hourly: Object.keys(MARINE).join(','),
    length_unit: 'imperial',
    temperature_unit: 'fahrenheit',
  })}`;
  return mapSeries(await getJson<OmResponse>(url), MARINE);
}

export async function fetchAir(lat: number, lon: number, days = 7): Promise<OmResult> {
  const url = `${host('air-quality-api')}/air-quality?${qs({ ...common(lat, lon, days), hourly: Object.keys(AIR).join(',') })}`;
  return mapSeries(await getJson<OmResponse>(url), AIR);
}

/** Re-key a series onto another hourly timeline by timestamp. */
export function alignTo(time: number[], srcTime: number[], values: Series): Series {
  const byT = new Map<number, number | null>();
  srcTime.forEach((t, i) => byT.set(t, values[i] ?? null));
  return time.map((t) => byT.get(t) ?? null);
}
