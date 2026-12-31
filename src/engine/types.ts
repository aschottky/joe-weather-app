// Core types for the Joe Weather scoring engine.
// Canonical units everywhere: °F, mph, ft, inches, cfs, miles, hPa, %.

/** Raw hourly series a source adapter can fill in. */
export type SeriesKey =
  | 'temp' | 'feels' | 'humidity' | 'dewpoint'
  | 'precip' | 'precipProb' | 'weatherCode'
  | 'cloud' | 'cloudLow' | 'cloudMid' | 'cloudHigh'
  | 'visibility' | 'cape' | 'pressure'
  | 'windSpeed' | 'windDir' | 'gust' | 'jetWind'
  | 'uv' | 'snowfall' | 'snowDepth' | 'freezingLevel'
  | 'waveHeight' | 'swellHeight' | 'swellPeriod' | 'swellDir'
  | 'swell2Height' | 'swell2Period' | 'swell2Dir' | 'windWaveHeight' | 'sst'
  | 'aqi' | 'pm25'
  | 'riverFlow' | 'riverStage'
  | 'kp';

export type Series = (number | null)[];

export interface TideEvent { t: number; height: number; type: 'H' | 'L' }

export interface BuoyObs {
  station: string;
  t: number;
  waveHeightFt: number | null;
  periodS: number | null;
  dir: number | null;
  windMph: number | null;
  waterTempF: number | null;
}

export interface WeatherAlert {
  event: string;
  severity: string;
  onset: number;
  ends: number;
  headline?: string;
}

/** Everything the engine needs for one location, aligned to one hourly timeline. */
export interface ForecastBundle {
  lat: number;
  lon: number;
  /** Feet. Model grid elevation, or the spot's own elevation when given. */
  elevation: number | null;
  tz: string;
  generatedAt: number;
  /** Unix seconds, start of each hour. Usually begins yesterday so trends work on day 1. */
  time: number[];
  series: Partial<Record<SeriesKey, Series>>;
  sources: Partial<Record<SeriesKey | 'tides' | 'alerts' | 'snowBase', string>>;
  tides?: TideEvent[];
  alerts?: WeatherAlert[];
  /** Observed snow depth from a nearby SNOTEL station. */
  snowBase?: { depthIn: number; station: string; date: string };
  /** Latest reading from the nearest NDBC buoy. */
  buoy?: BuoyObs;
  /** Adapter warnings, e.g. a source that was down. */
  notes?: string[];
}

/**
 * Inside `ideal` a factor is perfect. The edge of `ok` means "marginal": it scores 0.4,
 * and beyond it the score falls to a 0.05 floor over the same distance again.
 */
export interface Range { ideal: [number, number]; ok: [number, number] }

export interface Spot {
  id?: string;
  name: string;
  lat: number;
  lon: number;
  /** Feet. Used for summits and ski areas. */
  elevation?: number;
  /** Bearing the shore faces, toward the water (degrees true). */
  facing?: number;
  /** Swell directions that reach the spot, clockwise from [0] to [1] (degrees, "from"). */
  swellWindow?: [number, number];
  /** Calibrates estimated surf height for this break (sheltered < 1 < focused). */
  surfScale?: number;
  /** Hunting: the direction the hunter looks, where game comes from. */
  standFacing?: number;
  water?: 'ocean' | 'river' | 'lake';
  /**
   * Preferred ranges per activity at this spot, e.g. surf likes mid tide here,
   * paddling needs 250–1500 cfs. Keyed by profile id. Can add factors a profile lacks.
   */
  prefs?: Partial<Record<string, Partial<Record<FactorKey, Range>>>>;
  tideStation?: string;
  buoy?: string;
  usgsSite?: string;
  nwpsGauge?: string;
  snotel?: string;
}

/** Derived per-hour values a profile can score. See factors.ts. */
export type FactorKey =
  | 'temp' | 'feels' | 'dewpoint' | 'humidity' | 'dewSpread'
  | 'precip' | 'precipProb' | 'rain'
  | 'windSpeed' | 'windKt' | 'gust' | 'gustSpreadKt'
  | 'onshoreMph' | 'kiteAngle' | 'scentAngle'
  | 'surfHeight' | 'swellPeriod' | 'waveHeight' | 'waterTemp'
  | 'tide' | 'tideMovement'
  | 'riverFlow'
  | 'pressureTrend3h' | 'pressureRise12h' | 'tempDrop24h'
  | 'snow24' | 'snowDepthIn'
  | 'visibility' | 'cloud' | 'uv' | 'aqi' | 'lightning'
  | 'sunAlt' | 'moonGlare' | 'moonPhaseStrength' | 'solunar'
  | 'kpMargin' | 'jetWind';

export interface FactorSpec extends Range {
  key: FactorKey;
  weight: number;
  /** Outside these limits the hour is vetoed (score 0). */
  hard?: { min?: number; max?: number };
  /** Without data for this factor the hour can't be scored at all. */
  required?: boolean;
}

export type Gate = 'any' | 'daylight' | 'civil' | 'dark' | 'legal-light' | 'overnight';
export type Skill = 'beginner' | 'intermediate' | 'advanced';
export type Family = 'water' | 'fish-hunt' | 'land' | 'sky-snow';

export type FactorOverrides = Partial<Record<FactorKey, Partial<Omit<FactorSpec, 'key'>>>>;

export interface Profile {
  id: string;
  name: string;
  family: Family;
  emoji: string;
  /** Which hours count at all. */
  gate: Gate;
  /** Shortest window worth going out for. */
  minHours: number;
  /** Night activities group hours noon-to-noon, so a night belongs to the evening's date. */
  night?: boolean;
  factors: FactorSpec[];
  /** Intermediate is the default; presets override factor ranges. */
  presets?: Partial<Record<Skill, FactorOverrides>>;
  /** NWS alert events that veto an hour, on top of the shared list. */
  vetoAlerts?: string[];
}

/** Local weekdays (0 = Sunday) and hours [from, to) the user is free. */
export interface AvailabilityRule { days: number[]; from: number; to: number }
export type Availability = AvailabilityRule[];

export interface ScoreOptions {
  skill?: Skill;
  /** User tweaks from the Preferences page. */
  overrides?: FactorOverrides;
  availability?: Availability;
  /** Unix seconds. Hours before the current hour are ignored. Defaults to bundle.generatedAt. */
  now?: number;
  /** Hours at or above this can extend a window. */
  threshold?: number;
  /** Hunting: minutes before sunrise / after sunset that count as legal light. */
  legalLightMinutes?: number;
}

export interface FactorResult { key: FactorKey; value: number | null; s: number | null; weight: number }

export interface HourScore {
  t: number;
  /** 0–100, or null when required data is missing. */
  score: number | null;
  /** In the activity's gate and the user's availability. */
  eligible: boolean;
  factors: FactorResult[];
  veto?: string;
}

export type Confidence = 'high' | 'medium' | 'low';
export type Label = 'Golden' | 'Solid' | 'Meh' | 'Skip';

export interface Chip { key: FactorKey | 'alert'; text: string; tone: 'good' | 'bad' | 'caution' }

export interface Window {
  start: number;
  /** Exclusive: the end of the last hour. */
  end: number;
  peakStart: number;
  peakEnd: number;
  score: number;
}

export interface DayResult {
  date: string;
  score: number | null;
  label: Label | null;
  window: Window | null;
  confidence: Confidence | null;
  reasons: Chip[];
  /** Why a day has no score. */
  note?: string;
}

export interface ActivityResult {
  profileId: string;
  hours: HourScore[];
  days: DayResult[];
}
