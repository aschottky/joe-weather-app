// "What does the sky look like right now?" Maps Open-Meteo's current conditions
// (WMO weather codes) to a small set of looks the home hero can show.

export type Sky =
  | 'clear-day' | 'clear-night' | 'golden-hour' | 'partly-cloudy' | 'overcast'
  | 'fog' | 'rain' | 'storm' | 'snow' | 'windy';

export interface SkyInput {
  weatherCode: number;
  isDay: boolean;
  gustMph?: number | null;
  /** Unix seconds. */
  now: number;
  sunrise?: number | null;
  sunset?: number | null;
}

const GOLDEN_MINUTES = 45;

export function skyFor({ weatherCode: c, isDay, gustMph, now, sunrise, sunset }: SkyInput): Sky {
  if (c >= 95) return 'storm';                                   // thunderstorm (+ hail)
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow'; // snow, snow grains, snow showers
  if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain'; // drizzle, rain, freezing rain, showers
  if (c === 45 || c === 48) return 'fog';
  if ((gustMph ?? 0) >= 30) return 'windy';
  const nearSun = [sunrise, sunset].some((t) => t && Math.abs(now - t) <= GOLDEN_MINUTES * 60);
  if (c <= 2 && nearSun) return 'golden-hour';
  if (c === 3) return 'overcast';
  if (!isDay) return 'clear-night';
  return c === 0 ? 'clear-day' : 'partly-cloudy';
}

/** Human wording for a caption: "light rain", "clear skies". */
export const SKY_WORDS: Record<Sky, string> = {
  'clear-day': 'clear skies',
  'clear-night': 'a clear night',
  'golden-hour': 'golden hour',
  'partly-cloudy': 'some clouds',
  overcast: 'overcast',
  fog: 'fog',
  rain: 'rain',
  storm: 'thunderstorms',
  snow: 'snow',
  windy: 'wind',
};
